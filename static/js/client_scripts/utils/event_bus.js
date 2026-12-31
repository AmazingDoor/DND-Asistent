class EventBus {
    constructor() {
        this.listeners = new Map();
    }

    subscribe(event, callback) {
        if(!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }

        this.listeners.get(event).add(callback);

        return () => this.listeners.get(event)?.delete(callback);

    }

    subscribeToEvents(event_array, callback) {
        event_array.forEach((event) => {
            this.subscribe(event, callback);
        });
    }

    publish(event, ...args) {
        this.listeners.get(event)?.forEach(fn => fn(...args));
    }
}

export const bus = new EventBus();

export const EVENTS = {
    ABILITY_CHANGED: "ability_changed",
    CLASS_CHANGED: "class_changed",
    RACE_CHANGED: "race_changed",
    BACKGROUND_CHANGED: "background_changed",
    CLASS_SKILL_SELECTED: "class_skill_selected",
    USE_SPELL_BOOK_CLICKED: "use_spell_book_clicked",
    RACE_SKILL_SELECTED: "race_skill_selected",
    RACE_ABILITY_SELECTED: "race_ability_selected",
    RACE_LANGUAGE_SELECTED: "race_language_selected",
    LEVEL_UPDATED: "level_updated",
    INVENTORY_ITEM_SELECTED: "inventory_item_selected",
    WEAPON_SELECTED: "weapon_selected",
    ARMOR_SELECTED: "armor_selected",
    SPELL_BOOK_SPELL_SELECTED: "spell_book_spell_selected",
    SPELL_PREPARED: "spell_prepared",
    SPELL_SLOT_COUNT_CHANGED: "spell_slot_count_changed",
    MAX_PREPARED_SPELLS_HIT: "max_prepared_spells_hit",
    ENABLE_PREPARED_SPELL_CHECKBOXES: "enable_checkboxes",
    SPELL_CASTED: "spell_casted",
    CANTRIP_CASTED: "cantrip_casted",
    HEALTH_UPDATED: "health_updated",
    LONG_REST: "long_rest",
    SHORT_REST: "short_rest",
    CANTRIP_PREPARED: "cantrip_prepared",
    WEAPON_EQUIPPED: "weapon_equipped",
    ARMOR_EQUIPPED: "armor_equipped",
    CURRENCY_CHANGED: "currency_changed",
    CLASS_TAB_CHANGED: "class_tab_changed",
    CLASS_LEVEL_CHANGED: "class_level_changed"

};

export const INITIAL_EVENTS = {
    UPDATE_PREPARED_SPELL_COUNT: "update_prepared_spell_count",
    DISABLE_PREPARED_SPELL_CHECKBOXES: "disable_prepared_spell_checkboxes",
    UPDATE_CANTRIP_DISPLAY: "update_cantrip_display",
    UPDATE_CONCENTRATION: "update_concentration",
    UPDATE_WEAPON_DISPLAY: "update_weapon_display",
    UPDATE_CURRENCY: "update_currency",
    UPDATE_REMOVE_EXACT_CHECKBOX: "update_remove_exact_checkbox"
};

export const SAVE_EVENTS = {
    SAVE_CLASS : "save_class",
    SAVE_RACE: "save_race",
    SAVE_BACKGROUND: "save_background",
    SAVE_INVENTORY: "save_inventory"
};