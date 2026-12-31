import { PROFICIENCIES } from "../shared/class_proficiencies.js";
import { CLASSES, SKILLS } from "../shared/data_enums.js";
import { getMagicSlots, getMulticlassingLevelToAdd } from "../shared/spell_caster_slot_map.js";
import { ClassPage } from "./class_page.js";
import { ClassTab } from "./class_tab.js";
import { saveClassData } from "./save_handler.js";
import { EVENTS, bus } from "./utils/event_bus.js";
import { emitSignal, getSocket } from "./utils/socket_emitter.js";


export class ClassesHandler {
    constructor(socket) {
        const build_spell_section_subscriptions = [EVENTS.CLASS_CHANGED];
        bus.subscribeToEvents(build_spell_section_subscriptions, () => {this.handleSpellBuilding()});

        this.socket = socket;

        this.character_classes = [];
        this.main_class = new ClassTab(this, true);
        this.main_class.setActive();

        this.max_spell_slots = [];
        this.spell_slots_used = [];
        this.concentration = "";
        this.max_pact_magic_slots = [];
        this.pact_magic_slots_used = [];


        document.getElementById('add-class-button').addEventListener('click', () => {this.addClassPressed()});        
    }

    isMulticlassing() {
        /*returns true if the character has multiple classes*/
        return this.character_classes > 0;
    }

    setMaxPactMagicSlots() {
        const all_class_pages = this.getClassPages();
        if(this.getClassIDs().includes(CLASSES.WARLOCK)) {
            all_class_pages.forEach((page) => {
                if(page.class_id == CLASSES.WARLOCK) {
                    this.max_pact_magic_slots = getMagicSlots(page.class_id).spell_slots[page.class_level];
                }
            });
        } else {
            this.max_pact_magic_slots = [];
        }

        this.ensureUsedPactMagicSpellSlotIntegrity();
        console.log(this.pact_magic_slots_used);
        console.log(this.max_pact_magic_slots);
    }

    ensureUsedPactMagicSpellSlotIntegrity() {
        /*makes sure pact_magic_slots_used and max_pact_magic_slots are correct length*/
        if(this.pact_magic_slots_used.length < this.max_pact_magic_slots.length) {
            while(this.pact_magic_slots_used.length < this.max_pact_magic_slots.length) {
                this.pact_magic_slots_used.push(0);
            }
        } else if (this.pact_magic_slots_used.length > this.max_pact_magic_slots.length) {
            this.pact_magic_slots_used.length = this.max_pact_magic_slots.length;
        }

        this.pact_magic_slots_used.forEach((spell_slot_count, i) => {
            if(spell_slot_count > this.max_pact_magic_slots[i]) {
                this.pact_magic_slots_used[i] = this.max_pact_magic_slots[i];
            }
        });
    }

    getRemainingPactMagicSpellSlotsAtLevel(level) {
        if(this.max_pact_magic_slots.length >= level) {
            return this.max_pact_magic_slots[level] - this.pact_magic_slots_used[level];
        }
        return 0;
    }

    castPactMagicSpellAtLevel(level) {
        if(this.getRemainingPactMagicSpellSlotsAtLevel(level) > 0) {
            this.pact_magic_slots_used[level]++;
            return true;
        }
        return false;
    }

    handlePactMagicSlotsOnLevelIncrease() {
        if(this.getClassIDs().includes(CLASSES.WARLOCK)) {
            const all_class_pages = this.getClassPages();
            all_class_pages.forEach((page) => {
                if(page.class_id == CLASSES.WARLOCK) {
                    let filled_pact_magic_slots = [];
                    this.spell_slots_used.forEach((slot) => {
                        if(slot > 0) {
                            filled_pact_magic_slots.push(slot);
                        }
                    });
                    this.pact_magic_slots_used.push(0);
                    let filled_slot_index = 0;
                    this.max_pact_magic_slots.forEach((slot, i) => {
                        if(slot > 0) {
                            if(filled_pact_magic_slots.length > filled_slot_index) {
                                this.pact_magic_slots_used[i] = filled_pact_magic_slots[filled_slot_index];
                                filled_slot_index++;
                            }
                        }
                    });
                }
            });
        }
    }

    getRemainingSpellSlotsAtLevel(level) {
        /*return the remaining spell slots at the level provided*/
        if(this.spell_slots_used.length > level) {
            return this.max_spell_slots[level] - this.spell_slots_used[level];
        }
        return 0;
    }

    castSpellAtLevel(level) {
        /*
        -increase used spell count at level provided if there are remaining spell slots
        -returns true on cast success
        */
        if(this.getRemainingSpellSlotsAtLevel(level) > 0) {
            this.spell_slots_used[level]++;
            return true;
        }
        return false;
    }

    setConcentration(spell_name) {
        this.concentration = spell_name;
    }

    async resetSpellSlotsFull() {
        this.spell_slots_used.fill(0);
        await this.saveClasses();
    }

    async resetSpellSlotsHalf() {
        this.max_spell_slots.forEach((max_count, i) => {
            const new_count = max_count / 2;
            if(this.spell_slots_used[i] > new_count) {
                this.spell_slots_used[i] = new_count;
            }
        });
        await this.saveClasses();
    }

    setMaxSpellSlots() {
        /*sets max spell slots based on classes and levels*/
        if(!this.isMulticlassing()) {
            this.max_spell_slots = getMagicSlots(this.main_class.getClassPage().class_id).spell_slots[this.getCharacterLevel() - 1] || [];
        } else {
            let caster_level = 0;
            const all_class_pages = this.getClassPages();
            all_class_pages.forEach((page) => {
                caster_level += getMulticlassingLevelToAdd(page.class_id, page.class_level);
            });
            this.max_spell_slots = getMagicSlots("MULTI_CLASS", caster_level);
        }
        this.ensureUsedSpellSlotIntegrity();
    }

    ensureUsedSpellSlotIntegrity() {
        /*makes sure spell_slots_used and max_spell_slots are correct length*/
        if(this.spell_slots_used.length < this.max_spell_slots.length) {
            while(this.spell_slots_used.length < this.max_spell_slots.length) {
                this.spell_slots_used.push(0);
            }
        } else if (this.spell_slots_used.length > this.max_spell_slots.length) {
            this.spell_slots_used.length = this.max_spell_slots.length;
        }

        this.spell_slots_used.forEach((spell_slot_count, i) => {
            if(spell_slot_count > this.max_spell_slots[i]) {
                this.spell_slots_used[i] = this.max_spell_slots[i];
            }
        });
    }

    addClassPressed() {
        //runs when add class button pressed
        let option_available = false;
        this.character_classes.forEach((tab) => {
            const class_id = tab.getClassPage().getClassID();
            if(class_id == CLASSES.OPTION) {
                option_available = true;
            }
        });

        if(!option_available) {
            this.createClassTab();
        }
    }

    getSelectedSpells() {
        //return an array of all selected spells with no duplicates between all classes.
        const spells_set = new Set();

        this.main_class.getClassPage().spells.filter(spell => spell.type !== ClassPage.SPELL_LIST_TYPES.SPELL_OPTION).forEach((spell) => {
            spells_set.add(spell);
        });

        this.character_classes.forEach((c) => {
            const class_page = c.getClassPage();
            const spell_array = class_page.spells;
            spell_array.filter(spell => spell.type !== ClassPage.SPELL_LIST_TYPES.SPELL_OPTION).forEach((spell) => {
                spells_set.add(spell);
            });
        });

        return [...spells_set];
    }

    getClassPages() {
        //Return an array of all of the class pages the character has including the main class
        let pages = [this.main_class.getClassPage()];
        this.character_classes.forEach((c) => {
            pages.push(c.getClassPage());
        });
        return pages;
    }

    getTotalPreparedSpellCount() {
        //return max number of prepared spells from all classes
        let count = 0;
        count += this.main_class.getClassPage().getClassPreparedSpellCount();
        this.character_classes.forEach((c) => {
            const class_page = c.getClassPage();
            count += class_page.getClassPreparedSpellCount();
        });
        return count;
    }

    getTotalPreparedCantripCount() {
        //return max number of prepared cantrips from all classes
        let count = 0;
        count += this.main_class.getClassPage().getClassPreparedCantripCount();
        this.character_classes.forEach((c) => {
            const class_page = c.getClassPage();
            count += class_page.getClassPreparedCantripCount();
        });

        return count;
    }

    getSelectedCantrips() {
        //return all selected cantrips from every class with no duplicates
        const cantrips_set = new Set();

        this.main_class.getClassPage().cantrips.filter(cantrip => cantrip.type !== ClassPage.SPELL_LIST_TYPES.SPELL_OPTION).forEach((cantrip) => {
            cantrips_set.add(cantrip);
        });

        this.character_classes.forEach((c) => {
            const class_page = c.getClassPage();
            const cantrip_array = class_page.cantrips;
            cantrip_array.filter(cantrip => cantrip.type !== ClassPage.SPELL_LIST_TYPES.SPELL_OPTION).forEach((cantrip) => {
                cantrips_set.add(cantrip);
            });
        });

        return [...cantrips_set];
    }

    updateSpellOptions() {
        //update the spell select options so that the same spell can not be chosen twice
        this.main_class.getClassPage().updateSpellOptionLists();
        this.character_classes.forEach((c) => {
            c.getClassPage().updateSpellOptionLists();
        });
    }

    updateCantripOptions(cantrip_options) {
        //update the cantrip select options so that the same cantrip can not be chosen twice
        this.main_class.getClassPage().updateCantripOptionLists(cantrip_options);
        this.character_classes.forEach((c) => {
            c.getClassPage().updateCantripOptionLists(cantrip_options);
        });
    }

    getMainClassData() {
        //return the class data of the main class
        return this.main_class.getClassPage().getClassData();
    }

    getMainClassTab() {
        //return the main class tab
        return this.main_class;
    }

    addClass(class_tab) {
        //adds the class tab to the array
        this.character_classes.push(class_tab);
    }

    removeClass(class_tab) {
        //removes the class tab from the array
        this.character_classes.filter(o => o != class_tab);
    }

    async loadSaveData() {
        //request and load data for all classes
        emitSignal('require_class_data', {char_id: char_id});
        return new Promise((resolve) => {
            getSocket().once('sent_class_data', (save_data) => {
                const classes = save_data.classes;
                const main_class = save_data.main_class;
                this.spell_slots_used = save_data.spell_slots_used;
                this.pact_magic_slots_used = save_data.pact_magic_slots_used;
                if(classes.length > 0) {
                    classes.forEach(async (class_data) => {
                        const new_class_tab = this.createClassTab();
                        const new_class_page = new_class_tab.getClassPage();
                        await new_class_page.loadSaveData(class_data);
                    });
                }
                if(Object.keys(main_class).length > 0) {
                    this.main_class.getClassPage().loadSaveData(main_class);
                }
                this.main_class.setActive();
                this.setMaxSpellSlots();
                this.setMaxPactMagicSlots();
                resolve(save_data);
            });
        });
    }

    async saveClasses() {
        //saves all class data
        this.getFilteredSkills();
        await saveClassData(this.getSaveData());
    }

    getSaveData() {
        //return dictionary of save data for all classes
        let save_dict = {classes: [], 
            main_class: this.main_class.getClassPage().getSaveData(),
            spell_slots_used: this.spell_slots_used,
            pact_magic_slots_used: this.pact_magic_slots_used
        };
        this.character_classes.forEach((class_tab) => {
            const save_data = class_tab.getClassPage().getSaveData();
            save_dict.classes.push(save_data);
        });

        return save_dict;
    }

    getClassIDs() {
        //return array of class ids from the classes the character has
        let ids = [];
        const all_class_pages = this.getClassPages();
        all_class_pages.forEach((page) => {
            ids.push(page.class_id);
        }); 
        return ids;
    }

    createClassTab() {
        //creates a new class tab
        const new_tab = new ClassTab(this);
        this.addClass(new_tab);
        new_tab.setActive();
        return new_tab;
    }

    getFilteredSkills() {
        //returns an array of all skills from all classes with no duplicates
        let all_skills = [];
        const main_class_page = this.main_class.getClassPage();
        all_skills.push(...main_class_page.chosen_skills);
        all_skills.push(...main_class_page.default_skills);
        this.character_classes.forEach((class_tab) => {
            const class_page = class_tab.getClassPage();
            all_skills.push(...class_page.chosen_skills);
            all_skills.push(...class_page.default_skills);
        });

        const unique = [...new Set(all_skills)].filter((skill) => skill != SKILLS.OPTION);
        return unique;
    }

    getCharacterLevel() {
        //return the sum of all class levels
        let level = 0;
        level += this.main_class.getClassPage().class_level;
        this.character_classes.forEach((class_tab) => {
            const class_page = class_tab.getClassPage();
            level += class_page.class_level;
        });

        return level;
    }

    getSavingThrows() {
        //return the saving throws of only the main class
        const main_class_id = this.main_class.getClassPage().class_id;
        if(main_class_id == CLASSES.OPTION) {
            return [];
        }

        return PROFICIENCIES[main_class_id].saving_throws;
    }

    handleSpellBuilding() {
        //start building the spell section for each class page
        this.main_class.getClassPage().handleSpellBuilding();
        this.character_classes.forEach((c) => {
            c.getClassPage().handleSpellBuilding();
        });
    }

    isInRange(num, min, max) {
        //returns true if the number is, or is between, min or max
        if(num >= min && num <= max) {
            return true;
        }
    }
    
    getProficiencyBonus() {
        //return the proficiency bonus based on character level
        const character_level = this.getCharacterLevel();
        if (this.isInRange(character_level, 1, 4)) {
            return 2;
        } else if (this.isInRange(character_level, 5, 8)) {
            return 3;
        } else if (this.isInRange(character_level, 9, 12)) {
            return 4;
        } else if (this.isInRange(character_level, 13, 16)) {
            return 5;
        } else if (this.isInRange(character_level, 17, 20)) {
            return 6;
        } else {return 0;}
    }
}