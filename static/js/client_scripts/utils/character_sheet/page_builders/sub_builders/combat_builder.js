import { getSpellCastingAbilityScore, getCharacterAbilityModifiers} from "../../character_data_handler.js";
import { getSpellData, getClassName, isUsingSpellbook, getCurrentSpellSlots, setCurrentSpellSlots, getCantripData, getConcentration, setConcentration, decrementCurrentSpells } from "../../mappers/class_mapper.js";
import { saveClassData } from "../../../../save_handler.js";
import { getMagicSlots } from "../../../../../shared/spell_caster_slot_map.js";
import { getPreparedCantripCount, getPreparedSpellCount } from "../../../../../shared/spell_data_filterer.js";
import { bus, EVENTS, INITIAL_EVENTS, SAVE_EVENTS } from "../../../event_bus.js";
import { InventoryManager } from "../../inventory_items.js";
import { Client } from "../../../../../client.js";
import { ClassPage } from "../../../../class_page.js";


const concentrationSpellName = document.getElementById('concentration-spell-name');
const spellSlotDisplays = document.getElementById('spell-slot-displays');
const spellDisplayList = document.getElementById('combat-spell-display-list');
const weapon_display_list = document.getElementById('combat-weapon-display-list');
const resetSpellsButton = document.getElementById('reset-spell-slots-button');

const cantrip_display_list = document.getElementById('combat-cantrip-display-list');

let max_spell_level = 0;

const update_data_subscribe_events = [EVENTS.CLASS_LEVEL_CHANGED, EVENTS.CLASS_CHANGED, 
    EVENTS.USE_SPELL_BOOK_CLICKED, EVENTS.SPELL_BOOK_SPELL_SELECTED, EVENTS.SPELL_PREPARED];
bus.subscribeToEvents(update_data_subscribe_events, updateData);


const update_current_spell_slots_subscriptions = [EVENTS.CLASS_LEVEL_CHANGED, EVENTS.SPELL_CASTED, 
    EVENTS.LONG_REST, EVENTS.SHORT_REST];
bus.subscribeToEvents(update_current_spell_slots_subscriptions, updateCurrentSpellSlots);

const update_cantrip_display_subscriptions = [INITIAL_EVENTS.UPDATE_CANTRIP_DISPLAY, EVENTS.CANTRIP_SELECTED, EVENTS.CLASS_LEVEL_CHANGED];
bus.subscribeToEvents(update_cantrip_display_subscriptions, updateCantripDisplay);


const update_concentration_subscriptions = [INITIAL_EVENTS.UPDATE_CONCENTRATION, EVENTS.SPELL_CASTED, EVENTS.CANTRIP_CASTED];
bus.subscribeToEvents(update_concentration_subscriptions, updateConcentrationSpell);

resetSpellsButton.addEventListener("click", () => resetSpellsButtonPressed());

const update_weapon_display_subscriptions = [INITIAL_EVENTS.UPDATE_WEAPON_DISPLAY, EVENTS.WEAPON_EQUIPPED];
bus.subscribeToEvents(update_weapon_display_subscriptions, updateWeaponDisplay);

function resetSpellsButtonPressed() {
    const max_spell_slots = getMagicSlots(getClassName()).spell_slots[Client.Instance.classes_handler.getCharacterLevel() - 1];
    setCurrentSpellSlots(max_spell_slots);
    bus.publish(SAVE_EVENTS.SAVE_CLASS);
    updateCurrentSpellSlots();

}

export function updateConcentrationSpell() {
    const concentration_spell = getConcentration();
    if(concentration_spell !== null && concentration_spell !== undefined) {
        concentrationSpellName.textContent = concentration_spell;
    }
}

export function updateCurrentSpellSlots() {
    spellSlotDisplays.textContent = '';
    const current_spell_slot_count = getCurrentSpellSlots();
    const spell_level_count = current_spell_slot_count.length;

    for(let i = 0; i < spell_level_count; i++) {
        if(current_spell_slot_count[i] != null && current_spell_slot_count[i] != undefined) {
            const display_div = document.createElement('div');
            spellSlotDisplays.appendChild(display_div);
            const t = document.createElement('p');
            let spell_level = i + 1;
            let spell_level_text = '';
            switch (spell_level) {
                case 1: 
                    spell_level_text = spell_level + "st";
                    break;
                case 2:
                    spell_level_text = spell_level + "nd";
                    break;
                case 3:
                    spell_level_text = spell_level + "rd";
                    break;
                default:
                    spell_level_text = spell_level + "th";
                    break;
            }
            const spell_count = current_spell_slot_count[i];
            t.textContent = spell_level_text + ": " + spell_count + " ";
            display_div.appendChild(t);
        }
    }

}

export function updateData() {
    spellDisplayList.textContent = '';
    let total_prepared_spell_count = Client.Instance.classes_handler.getTotalPreparedSpellCount();
    const class_pages = Client.Instance.classes_handler.getClassPages();
    class_pages.forEach((page) => {
        const spells_data = page.getSpellsData();
        spells_data.forEach((spell_dict) => {
            if(spell_dict.type == ClassPage.SPELL_LIST_TYPES.SPELL) {
                addSpell(spell_dict.data, page.class_id);
            } else {
                addEmpty(spellDisplayList);
            }
        });
    });

    updateCurrentSpellSlots();

    return;
    //let knownSpellCount = getPreparedSpellCount(Client.classes_handler.);
    let prepared_spell_count = 0;

    let spell_data_array;
    if (isUsingSpellbook()) {
        let int_modifier = getCharacterAbilityModifiers().int;

        spell_data_array = InventoryManager.instance.getPreparedSpellsFromBooks();
        prepared_spell_count = parseInt(Client.Instance.classes_handler.getCharacterLevel()) + parseInt(int_modifier);
        if(prepared_spell_count < 1) {
            prepared_spell_count = 1;
        }
    } else {
        spell_data_array = getSpellData();
        prepared_spell_count = total_prepared_spell_count;
    }

    for(let i = 0; i < prepared_spell_count; i++) {
        if(i < spell_data_array.length) {
            addSpell(spell_data_array[i]);
        } else {
            addEmpty(spellDisplayList);
        }
    }
}

function updateCantripDisplay() {
    cantrip_display_list.textContent = '';
    let known_cantrip_count = getPreparedCantripCount('');
        const cantrip_data_array = getCantripData();

        for(let i = 0; i < known_cantrip_count; i++) {
            if(i < cantrip_data_array.length) {
                addCantrip(cantrip_data_array[i]);
            } else{
                addEmpty(cantrip_display_list);
            }
        }
}

function updateWeaponDisplay() {
    weapon_display_list.textContent = '';
    const equipped_weapons = InventoryManager.instance.getEquippedWeapons();
    equipped_weapons.forEach((weapon_data) => {
        addWeapon(weapon_data);
    });
}

function addEmpty(container) {
    const emtpyContainer = document.createElement('div');
    emtpyContainer.classList.add("combat-empty-container");

    const emptyText = document.createElement('t2');
    emptyText.textContent = "Unselected";
    emtpyContainer.appendChild(emptyText);

    container.appendChild(emtpyContainer);
}

function addSpell(spell_data, class_id) {
    const combatSpell = new CombatSpell(spell_data, class_id);
    combatSpell.addToParent(spellDisplayList);
}

class CombatSpell {
    constructor(spellData, class_id) {
        this.spell_data = spellData;
        this.spell_container = document.createElement('div');
        this.spell_container.classList.add("combat-spell-container");
        this.selected_spell_level = 0;
        
        const disable_cast_button_subscriptions = [EVENTS.SPELL_CASTED, EVENTS.CLASS_LEVEL_CHANGED, EVENTS.LONG_REST];
        bus.subscribeToEvents(disable_cast_button_subscriptions, () => this.disableCastButton());
        

        this.buildSpellDiv(class_id);
        this.disableCastButton();
    }

    buildSpellDiv(class_id) {
        this.spell_container.textContent = '';
        const top_container = document.createElement('div');
        top_container.classList.add('combat-spell-top-container');
        this.spell_container.appendChild(top_container);

        const spell_name = document.createElement('t3');
        spell_name.classList.add("combat-spell-name");
        spell_name.textContent = this.spell_data.name;
        top_container.appendChild(spell_name);

        if(this.spell_data.concentration) {
            const concentration_label = document.createElement('t3');
            concentration_label.textContent = " (uses concentration)";
            top_container.appendChild(concentration_label);
        }

        const cast_button_container = document.createElement('div');
        cast_button_container.classList.add("cast-button-container");
        top_container.appendChild(cast_button_container);

        this.cast_button = document.createElement('button');
        this.cast_button.textContent = "Cast";
        this.cast_button.addEventListener("click", () => {
            this.castButtonPressed();
        });
        top_container.appendChild(this.cast_button);

        const spell_level_div = document.createElement('div');
        spell_level_div.classList.add('combat-spell-level-div');
        this.spell_container.appendChild(spell_level_div);

        const spell_level_label = document.createElement('t3');
        spell_level_label.classList.add('spell-level-label');
        spell_level_label.textContent = "Level: ";
        spell_level_div.appendChild(spell_level_label);

        let player_level = Client.Instance.classes_handler.getCharacterLevel() - 1;
        let max_spell_level_array = getMagicSlots(class_id);
        max_spell_level = max_spell_level_array.spell_slots[player_level].length;

        this.damage_num = document.createElement('t3');
        this.heal_num = document.createElement('t3');
        this.spell_level_buttons = [];

        let selected_level_button = false;
        for (let i = this.spell_data.level; i <= max_spell_level; i++) {
            let spell_level_button = document.createElement('button');
            spell_level_button.textContent = i;
            spell_level_button.classList.add("spell-level-button");
            spell_level_div.appendChild(spell_level_button);
            
            let spell_level_num = i - 1;
            if(!selected_level_button) {
                spell_level_button.classList.add("selected-button");
                spell_level_button.disabled = true;
                selected_level_button = true;
            }

            if("heal_at_slot_level" in this.spell_data) {
                spell_level_button.addEventListener("click", (event) => {
                    this.setSpellDieData(this.heal_num, getCorrectSpellHeal(this.spell_data, i));
                });
                this.setSpellDieNum(this.heal_num, getCorrectSpellHeal(this.spell_data, i));
            }

            if("damage" in this.spell_data) {
                spell_level_button.addEventListener("click", (event) => {
                    this.setSpellDieData(this.damage_num, getCorrectSpellDamage(this.spell_data, i));
                });
                this.setSpellDieNum(this.damage_num, getCorrectSpellDamage(this.spell_data, i));
            }

            spell_level_button.addEventListener("click", (event) => {
                this.spellLevelButtonPressed(spell_level_button, spell_level_num);
            });

            this.spell_level_buttons.push(spell_level_button);
        }

        const bottom_container = document.createElement('div');
        bottom_container.classList.add('combat-spell-bottom-container');
        this.spell_container.appendChild(bottom_container);

        const spell_info_container = document.createElement('div');
        spell_info_container.classList.add("combat-spell-info-container");
        bottom_container.appendChild(spell_info_container);

        const casting_time_label = document.createElement('t3');
        casting_time_label.textContent = "cast Time: ";
        spell_info_container.appendChild(casting_time_label);

        const casting_time = document.createElement('t3');
        casting_time.textContent = this.spell_data.casting_time;
        spell_info_container.appendChild(casting_time);

        if("damage" in this.spell_data) {
            const damage_label = document.createElement('t3');
            damage_label.textContent = "Damage: ";
            spell_info_container.appendChild(damage_label);
            spell_info_container.appendChild(this.damage_num);
        }

        if("heal_at_slot_level" in this.spell_data) {
            const heal_label = document.createElement('t3');
            heal_label.textContent = "Healing: ";
            spell_info_container.appendChild(heal_label);
            spell_info_container.appendChild(this.heal_num);
        }

        const extra_info_container = document.createElement('div');
        extra_info_container.classList.add('extra-spell-data');
        this.spell_container.appendChild(extra_info_container);

        const extra_info_expand_container = document.createElement('div');
        extra_info_expand_container.classList.add('expand-spell-info');
        extra_info_container.appendChild(extra_info_expand_container);

        this.extra_info_expand_text = document.createElement('t3');
        this.extra_info_expand_text.textContent = "⯆";
        extra_info_expand_container.appendChild(this.extra_info_expand_text);

        this.hidden_data_container = document.createElement('div');
        this.hidden_data_container.classList.add("hidden-spell-data-container", "hidden");
        extra_info_container.appendChild(this.hidden_data_container);

        extra_info_expand_container.addEventListener("click", (action) => {
            this.expandSpellContainer(); 
        });

        this.stat_container = document.createElement('div');
        this.stat_container.classList.add('combat-spell-stat-container');
        this.hidden_data_container.appendChild(this.stat_container);

        const material_container = document.createElement('div');
        material_container.classList.add("horizontal-container");
        this.hidden_data_container.appendChild(material_container);

        const material_label_container = document.createElement('div');
        material_container.appendChild(material_label_container);

        const material_value_container = document.createElement('div');
        material_container.appendChild(material_value_container);

        const material_label = document.createElement('p');
        material_label.textContent = "Material: ";
        material_label_container.appendChild(material_label);

        const material_value = document.createElement('p');
        material_value.textContent = this.spell_data.material;
        material_value_container.appendChild(material_value);

        const spell_description_container = document.createElement('div');
        spell_description_container.classList.add('spell-description-container');
        this.hidden_data_container.appendChild(spell_description_container);

        const spell_description = document.createElement('p');
        const spell_descriptions = this.spell_data.desc;
        spell_descriptions.forEach((description) => {
            spell_description.textContent += description;
        });
        spell_description_container.appendChild(spell_description);
        this.addStat("Range: ", this.spell_data.range);
        this.addStat("Duration: ", this.spell_data.duration);
        this.addStat("Components: ", this.spell_data.components);
        this.addStat("School", this.spell_data.school);

    }

    addStat(label_text, value) {
        const container = document.createElement('div');
        container.classList.add('stat-container');
        this.stat_container.appendChild(container);

        const label = document.createElement('p');
        label.classList.add('stat-label');
        label.textContent = label_text;
        container.appendChild(label);

        const value_txt = document.createElement('p');
        value_txt.textContent = value;
        container.appendChild(value_txt);
    }

    disableCastButton() {
        const spell_slots_left = Client.Instance.classes_handler.getRemainingSpellSlotsAtLevel(this.selected_spell_level);
        console.log(spell_slots_left);
        if(spell_slots_left > 0) {
            this.cast_button.disabled = false;
        } else {
            this.cast_button.disabled = true;
        }
    }

    async castButtonPressed() {
        let new_spell_slots = getCurrentSpellSlots();
        if(Client.Instance.classes_handler.castSpellAtLevel(this.selected_spell_level)) {
            if(this.spell_data.concentration) {
                Client.Instance.classes_handler.setConcentration(this.spell_data.name);
            }

            await Client.Instance.classes_handler.saveClasses();
            bus.publish(EVENTS.SPELL_CASTED);
        }

    }

    expandSpellContainer() {
        if(this.hidden_data_container.classList.contains("hidden")) {
            this.extra_info_expand_text.textContent = "⯅";
            this.hidden_data_container.classList.remove("hidden");
        } else {
            this.extra_info_expand_text.textContent = "⯆";
            this.hidden_data_container.classList.add("hidden");
        }
    }

    spellLevelButtonPressed(selected_button, spell_level_num) {
        this.spell_level_buttons.forEach((button) => {
            if(button == selected_button) {
                button.classList.add("selected-button");
                button.disabled = true;
            } else {
                button.classList.remove("selected-button");
                button.disabled = false;
            }
        });
        this.selected_spell_level = spell_level_num;
        this.disableCastButton();
    }

    setSpellDieNum(dieNum, num) {
        dieNum.textContent = num;
    }

    setSpellDieData(dieNum, num) {
        this.setSpellDieNum(dieNum, num);
    }

    addToParent(parent) {
        parent.appendChild(this.spell_container);
    }
}

function getCorrectSpellDamage(spell_data, level) {
    if ("damage" in spell_data) {
        let damage_info = spell_data.damage;
        if ("damage_at_character_level" in damage_info) {
            for (let i = level; i > 0; i--) {
                if(damage_info.damage_at_character_level[i] !== undefined) {
                    return damage_info.damage_at_character_level[i];
                }
            }
        } else if ("damage_at_slot_level" in damage_info) {
            for (let i = level; i > 0; i--) {
                if(damage_info.damage_at_slot_level[i] !== undefined) {
                    return damage_info.damage_at_slot_level[i];
                }
            }
        }
    }
    return '';
}

function getCorrectSpellHeal(spell_data, level) {
    if("heal_at_slot_level" in spell_data) {
        let heal_data = spell_data.heal_at_slot_level;
        for(let i = level; i > 0; i--) {
            if(heal_data[i] !== undefined) {
                return heal_data[i].replace("MOD", getSpellCastingAbilityScore());

            }
        }
    }
}

function addCantrip(cantrip_data){
    const combatCantrip = new CombatCantrip(cantrip_data);
    combatCantrip.addToParent(cantrip_display_list);
}

class CombatCantrip {
     constructor(cantripData) {
        this.cantrip_data = cantripData;
        this.cantrip_container = document.createElement('div');
        this.cantrip_container.classList.add("combat-spell-container");
        this.buildCantrip();
    }

     buildCantrip() {
        const name_container = document.createElement('div');
        this.cantrip_container.appendChild(name_container);

        const name_text = document.createElement('h3');
        name_text.textContent = this.cantrip_data.name;
        name_container.appendChild(name_text);

        if(this.cantrip_data.concentration) {
            const concentration_container = document.createElement('div');
            concentration_container.classList.add('combat-cantrip-concentration-container');
            name_container.appendChild(concentration_container);

            const concentration_text = document.createElement('p');
            concentration_text.textContent = ("(Uses Concentration)");
            concentration_container.appendChild(concentration_text);
        }

        const cast_button_container = document.createElement('div');
        this.cantrip_container.appendChild(cast_button_container);
        
        const cast_button = document.createElement('button');
        cast_button.textContent = "Cast";
        cast_button.addEventListener("click", () => {
            this.castCantrip();
        })
        cast_button_container.appendChild(cast_button);

        const has_damage = Object.hasOwn(this.cantrip_data, "damage");

        if(has_damage) {
            const damage_container = document.createElement('div');
            this.cantrip_container.appendChild(damage_container);

            const damage_label = document.createElement('p');
            damage_label.textContent = "Damage: ";
            damage_container.appendChild(damage_label);

            const damage_num = document.createElement('p');
            const damage_at_level = this.cantrip_data.damage.damage_at_character_level;
            const player_level = Client.Instance.classes_handler.getCharacterLevel();

            let correct_level = 1;
            Object.entries(damage_at_level).forEach(([key, value]) => {
                key = parseInt(key);
                if(key <= player_level) {
                    correct_level = key;
                }
            });
            damage_num.textContent = damage_at_level[correct_level];
            damage_container.appendChild(damage_num);
            
        }

        const higher_level_container = document.createElement('div');
        higher_level_container.classList.add('combat-cantrip-higher-level-container');
        this.cantrip_container.appendChild(higher_level_container);

        const higher_level_text = document.createElement('p');
        const higher_level_array = this.cantrip_data.higher_level;
        higher_level_array.forEach((higher_level) => {
            higher_level_text.textContent += " " + higher_level;
        });

        const bottom_container = document.createElement('div');
        bottom_container.classList.add('combat-cantrip-bottom-container');
        this.cantrip_container.appendChild(bottom_container);

        bottom_container.addEventListener("click", () => {
            this.expandSpellContainer();
        });

        this.hidden_container_arrow = document.createElement('p');
        this.hidden_container_arrow.textContent = "⯆";
        bottom_container.appendChild(this.hidden_container_arrow);

        this.hidden_info_container = document.createElement('div');
        this.hidden_info_container.classList.add('cantrip-hidden-info', 'hidden');
        bottom_container.appendChild(this.hidden_info_container);

        this.stat_container = document.createElement('div');
        this.stat_container.classList.add('cantrip-stat-container');
        this.hidden_info_container.appendChild(this.stat_container);

        const components_container = this.addStat("Components: ", this.cantrip_data.components);
        const range_container = this.addStat("Range: ", this.cantrip_data.range);
        const duration_container = this.addStat("Duration: ", this.cantrip_data.duration);
        const ritual_container = this.addStat("Use Ritual: ", this.cantrip_data.ritual);
        const school_container = this.addStat("School: ", this.cantrip_data.school);
        if(has_damage) {
            const damage_type_container = this.addStat("Damage Type: ", this.cantrip_data.damage.damage_type.name);
        }

        const description_container = document.createElement('div');
        description_container.classList.add('combat-cantrip-description-container');
        this.hidden_info_container.appendChild(description_container);

        const description = document.createElement('p');
        description_container.appendChild(description);

        const descrpitions_array = this.cantrip_data.desc;
        descrpitions_array.forEach((d) => {
            description.textContent += d;
        });
     }

     addStat(label_text, value) {
        const stat_container = document.createElement('div');
        this.stat_container.appendChild(stat_container);
        

        const stat_label = document.createElement('p');
        stat_label.classList.add('cantrip-stat-label');
        stat_label.textContent = label_text;
        stat_container.appendChild(stat_label);

        const stat_value = document.createElement('p');
        stat_value.textContent = value;
        stat_container.appendChild(stat_value);
        return stat_container;
     }

     async castCantrip() {
        if(this.cantrip_data.concentration) {
            setConcentration(this.cantrip_data.name);
        }
        await saveClassData();
        bus.publish(EVENTS.CANTRIP_CASTED);
     }

    expandSpellContainer() {
        if(this.hidden_info_container.classList.contains("hidden")) {
            this.hidden_container_arrow.textContent = "⯅";
            this.hidden_info_container.classList.remove("hidden");
        } else {
            this.hidden_container_arrow.textContent = "⯆";
            this.hidden_info_container.classList.add("hidden");
        }
    }

     addToParent(parent_element) {
        parent_element.appendChild(this.cantrip_container);
     }
}

function addWeapon(weapon_data) {
    const combat_weapon = new CombatWeapon(weapon_data);
    combat_weapon.addToParent(weapon_display_list);
}

class CombatWeapon {
    constructor(weapon_data) {
        this.weapon_data = weapon_data;
        this.weapon_div = document.createElement('div');
        this.weapon_div.classList.add('combat-weapon-container');
        this.buildWeapon();
    }

    buildWeapon() {
        const name_container = document.createElement('div');
        this.weapon_div.appendChild(name_container);

        const name_text = document.createElement('h3');
        name_text.textContent = this.weapon_data.name;
        name_container.appendChild(name_text);

        if(Object.hasOwn(this.weapon_data, "damage")) {
            const damage_container = document.createElement('div');
            damage_container.classList.add('combat-weapon-damage-container');
            this.weapon_div.appendChild(damage_container);

            const damage_label = document.createElement('p');
            damage_label.textContent = "Damage: ";
            damage_container.appendChild(damage_label);

            const damage = this.weapon_data.damage;
            const damage_string = damage.count + "d" + damage.die;

            const damage_txt = document.createElement('p');
            damage_txt.textContent = damage_string;
            damage_container.appendChild(damage_txt);
        }

        this.stat_container = document.createElement('div');
        this.stat_container.classList.add('weapon-stat-container');
        this.weapon_div.appendChild(this.stat_container);

        const cost = this.weapon_data.cost;
        const cost_text = cost.amount + " " + cost.unit;
        this.addStat("Cost: ", cost_text);
        this.addStat("Damage Type: ", this.weapon_data.damage_type);
        this.addStat("Weight: ", this.weapon_data.weight);
        if(this.weapon_data.properties.length > 0) {
            const properties_container = document.createElement('div');
            properties_container.classList.add('combat-weapon-properties-container', 'horizontal-container');
            this.weapon_div.appendChild(properties_container);

            const properties_label_container = document.createElement('div');
            properties_container.appendChild(properties_label_container);

            const properties_value_container = document.createElement('div');
            properties_container.appendChild(properties_value_container)

            const properties_label = document.createElement('p');
            properties_label.textContent = "Properties: ";
            properties_label_container.appendChild(properties_label);

            const properties_value = document.createElement('p');
            properties_value_container.appendChild(properties_value);

            let i = 0;
            this.weapon_data.properties.forEach((property) => {
                properties_value.textContent += property;
                if(i < this.weapon_data.properties.length - 1) {
                    properties_value.textContent += "; ";
                }
                i++;
            });        
        }
    }

    addStat(label_text, value) {
        const container = document.createElement('div');
        this.stat_container.appendChild(container);

        const stat_label = document.createElement('p');
        stat_label.classList.add('weapon-stat-label');
        stat_label.textContent = label_text;
        container.appendChild(stat_label);

        const stat_value = document.createElement('p');
        stat_value.textContent = value;
        container.appendChild(stat_value);

    }

    addToParent(parent) {
        parent.appendChild(this.weapon_div);
    }
}