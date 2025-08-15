import { supabase } from './supabase';

// Business logic for MLM calculations

export class MLMCalculations {
  
  // Process spillover income when new slots are activated
  static async processSpillover() {
    try {
      // Get system settings
      const { data: settings } = await supabase
        .from('system_settings')
        .select('setting_key, setting_value')
        .in('setting_key', [
          'unilevel_enabled',
          'unilevel_rate',
          'unilevel_daily_cap',
          'unilevel_lifetime_cap'
        ]);

      const settingsMap = settings?.reduce((acc, setting) => {
        acc[setting.setting_key] = setting.setting_value;
        return acc;
      }, {} as Record<string, any>) || {};

      if (settingsMap.unilevel_enabled !== 'true') {
        return;
      }

      const spilloverRate = parseFloat(settingsMap.unilevel_rate) || 10;

      // Get unprocessed activations
      const { data: unprocessedActivations } = await supabase
        .from('slot_activations')
        .select('*')
        .eq('spillover_processed', false)
        .order('activated_at');

      if (!unprocessedActivations || unprocessedActivations.length === 0) {
        return;
      }

      // Process each activation individually
      for (const activation of unprocessedActivations) {
        await this.distributeSingleSpillover(spilloverRate, settingsMap);
      
        // Mark activation as processed
        await supabase
          .from('slot_activations')
          .update({ spillover_processed: true })
          .eq('id', activation.id);
      }
    } catch (error) {
      console.error('Error processing spillover:', error);
    }
  }

  // Distribute spillover to all active slots for a single activation
  private static async distributeSingleSpillover(spilloverRate: number, settings: Record<string, any>) {
    const dailyCap = parseFloat(settings.unilevel_daily_cap) || 500;
    const lifetimeCap = parseFloat(settings.unilevel_lifetime_cap) || 5000;

    // Get all active, non-matured slots
    const { data: eligibleSlots } = await supabase
      .from('slots')
      .select('id, user_id, unilevel_earnings')
      .eq('is_active', true)
      .eq('is_matured', false)
      .lt('unilevel_earnings', lifetimeCap);

    if (!eligibleSlots) return;

    const today = new Date().toISOString().split('T')[0];

    for (const slot of eligibleSlots) {
      // Check daily earnings
      const { data: todayEarnings } = await supabase
        .from('earnings')
        .select('amount')
        .eq('slot_id', slot.id)
        .eq('earning_type', 'unilevel')
        .gte('date_earned', `${today}T00:00:00Z`)
        .lt('date_earned', `${today}T23:59:59Z`);

      const todayTotal = todayEarnings?.reduce((sum, earning) => sum + parseFloat(earning.amount), 0) || 0;

      if (todayTotal >= dailyCap) {
        continue; // Skip if daily cap reached
      }

      // Calculate amount to credit (respecting caps)
      const remainingDaily = dailyCap - todayTotal;
      const remainingLifetime = lifetimeCap - slot.unilevel_earnings;
      const amountToCredit = Math.min(spilloverRate, remainingDaily, remainingLifetime);

      if (amountToCredit > 0) {
        // Add earning record
        await supabase.from('earnings').insert({
          user_id: slot.user_id,
          slot_id: slot.id,
          earning_type: 'unilevel',
          amount: amountToCredit,
          description: `Spillover from new slot activation`
        });

        // Update slot earnings
        const newTotal = slot.unilevel_earnings + amountToCredit;
        const isMatured = newTotal >= lifetimeCap;

        await supabase
          .from('slots')
          .update({
            unilevel_earnings: newTotal,
            is_matured: isMatured,
            matured_date: isMatured ? new Date().toISOString() : null
          })
          .eq('id', slot.id);

        // Update user balance
        await supabase.rpc('increment_user_balance', {
          user_id: slot.user_id,
          amount: amountToCredit
        });
      }
    }
  }

  // Process pairing bonuses
  static async processPairingBonuses() {
    try {
      const { data: settings } = await supabase
        .from('system_settings')
        .select('setting_key, setting_value')
        .in('setting_key', ['pairing_bonus', 'pairing_daily_cap', 'pairing_flush_enabled']);

      const settingsMap = settings?.reduce((acc, setting) => {
        acc[setting.setting_key] = setting.setting_value;
        return acc;
      }, {} as Record<string, any>) || {};

      const pairingBonus = parseFloat(settingsMap.pairing_bonus) || 100;
      const dailyCap = parseInt(settingsMap.pairing_daily_cap) || 10;
      const flushEnabled = settingsMap.pairing_flush_enabled === 'true';

      // Get all active slots with points
      const { data: activeSlots } = await supabase
        .from('slots')
        .select('*')
        .eq('is_active', true)
        .or('left_points.gt.0,right_points.gt.0');

      if (!activeSlots) return;

      const today = new Date().toISOString().split('T')[0];

      for (const slot of activeSlots) {
        // Calculate pairs
        const pairs = Math.min(slot.left_points, slot.right_points);
        if (pairs === 0) continue;

        // Check today's paid pairs
        const { data: todayPairs } = await supabase
          .from('earnings')
          .select('description')
          .eq('slot_id', slot.id)
          .eq('earning_type', 'pairing')
          .gte('date_earned', `${today}T00:00:00Z`)
          .lt('date_earned', `${today}T23:59:59Z`);

        const paidToday = todayPairs?.length || 0;
        const remainingPairs = Math.max(0, dailyCap - paidToday);
        const pairsToPay = Math.min(pairs, remainingPairs);

        if (pairsToPay > 0) {
          const totalAmount = pairsToPay * pairingBonus;

          // Add earning record
          await supabase.from('earnings').insert({
            user_id: slot.user_id,
            slot_id: slot.id,
            earning_type: 'pairing',
            amount: totalAmount,
            description: `${pairsToPay} pairs @ ₱${pairingBonus} each`
          });

          // Update slot pairing earnings
          await supabase
            .from('slots')
            .update({
              pairing_earnings: slot.pairing_earnings + totalAmount
            })
            .eq('id', slot.id);

          // Update user balance
          await supabase.rpc('increment_user_balance', {
            user_id: slot.user_id,
            amount: totalAmount
          });
        }

        // Handle point adjustments
        if (flushEnabled && pairs > dailyCap) {
          // Flush excess pairs and unmatched points
          await supabase
            .from('slots')
            .update({
              left_points: 0,
              right_points: 0
            })
            .eq('id', slot.id);
        } else {
          // Carry over remaining points
          const newLeftPoints = Math.max(0, slot.left_points - pairsToPay);
          const newRightPoints = Math.max(0, slot.right_points - pairsToPay);

          await supabase
            .from('slots')
            .update({
              left_points: newLeftPoints,
              right_points: newRightPoints
            })
            .eq('id', slot.id);
        }
      }
    } catch (error) {
      console.error('Error processing pairing bonuses:', error);
    }
  }

  // Place a new slot in the genealogy tree
  static async placeSlotInTree(newSlotId: string, referrerSlotId?: string) {
    try {
      if (!referrerSlotId) {
        return; // No referrer, slot stays at root level
      }

      // Find available position in referrer's downline
      const availablePosition = await this.findAvailablePosition(referrerSlotId);
      
      if (availablePosition) {
        await supabase.from('slot_genealogy').insert({
          parent_slot_id: availablePosition.slotId,
          child_slot_id: newSlotId,
          position: availablePosition.position,
          level: availablePosition.level
        });

        // Update genealogy counts will be handled by the trigger
      }
    } catch (error) {
      console.error('Error placing slot in tree:', error);
    }
  }

  // Find the next available position in the binary tree
  private static async findAvailablePosition(rootSlotId: string): Promise<{
    slotId: string;
    position: 'left' | 'right';
    level: number;
  } | null> {
    try {
      // Use breadth-first search to find available position
      const queue = [{ slotId: rootSlotId, level: 1 }];

      while (queue.length > 0) {
        const current = queue.shift()!;

        // Check if left position is available
        const { data: leftChild } = await supabase
          .from('slot_genealogy')
          .select('child_slot_id')
          .eq('parent_slot_id', current.slotId)
          .eq('position', 'left')
          .single();

        if (!leftChild) {
          return {
            slotId: current.slotId,
            position: 'left',
            level: current.level
          };
        }

        // Check if right position is available
        const { data: rightChild } = await supabase
          .from('slot_genealogy')
          .select('child_slot_id')
          .eq('parent_slot_id', current.slotId)
          .eq('position', 'right')
          .single();

        if (!rightChild) {
          return {
            slotId: current.slotId,
            position: 'right',
            level: current.level
          };
        }

        // Both positions filled, add children to queue
        queue.push({ slotId: leftChild.child_slot_id, level: current.level + 1 });
        queue.push({ slotId: rightChild.child_slot_id, level: current.level + 1 });
      }

      return null; // No available position found
    } catch (error) {
      console.error('Error finding available position:', error);
      return null;
    }
  }
}

// Database functions to be added via migration
export const databaseFunctions = `
-- Function to increment user balance
CREATE OR REPLACE FUNCTION increment_user_balance(user_id uuid, amount decimal)
RETURNS void AS $$
BEGIN
  UPDATE user_profiles 
  SET 
    available_balance = available_balance + amount,
    total_earnings = total_earnings + amount,
    updated_at = now()
  WHERE id = user_id;
END;
$$ LANGUAGE plpgsql;

-- Function to process daily tasks (called by cron or manually)
CREATE OR REPLACE FUNCTION process_daily_mlm_tasks()
RETURNS void AS $$
BEGIN
  -- This would be called by your application daily
  -- The actual processing is done in TypeScript for better control
  PERFORM 1;
END;
$$ LANGUAGE plpgsql;
`;