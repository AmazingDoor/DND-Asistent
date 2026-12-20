class SpellSlotHandler {
    constructor() {
        this.max_spell_slots = [];
        this.spell_slots_used = [];
    }

    reset_data() {
        this.max_spell_slots = [];
        this.spell_slots_used = [];
    }

    getRemainingSpellSlots() {
        let remaining_spell_slots = [];
        this.max_spell_slots.forEach((max_spell_slot_at_level, i) => {
            if(this.spell_slots_used.length >= i) {
                remaining_spell_slots[i] = max_spell_slot_at_level - this.spell_slots_used[i];
            } else {
                remaining_spell_slots[i] = max_spell_slot_at_level;
            }
        });

        return remaining_spell_slots;
    }

    getRemainingSpellSlotsAtLevel(spell_level_index) {
        if(this.max_spell_slots.length >= spell_level_index) {
            if(this.spell_slots_used.length >= spell_level_index) {
                return this.max_spell_slots[spell_level_index] - this.spell_slots_used[spell_level_index];
            }
            return this.max_spell_slots[spell_level_index];
        }
        return 0;
    }

    tryUseSpellAtLevel(spell_level_index) {
        /* 
        -increase used spell slot at index unless 0 current
        uses are left
        -returns true if spell used, otherwise returns false
        */
        const remaining_spell_slots = this.getRemainingSpellSlotsAtLevel(spell_level_index);
        if(remaining_spell_slots > 0) {
            this.spell_slots_used[spell_level_index]++;
            return true;
        }
        return false;
    }
}