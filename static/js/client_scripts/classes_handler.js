import { PROFICIENCIES } from "../shared/class_proficiencies.js";
import { CLASSES, SKILLS } from "../shared/data_enums.js";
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
        document.getElementById('add-class-button').addEventListener('click', () => {this.addClassPressed()});        
    }

    addClassPressed() {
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

    getSelectedCantrips() {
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
        this.main_class.getClassPage().updateSpellOptionLists();
        this.character_classes.forEach((c) => {
            c.getClassPage().updateSpellOptionLists();
        });
    }

    updateCantripOptions(cantrip_options) {
        this.main_class.getClassPage().updateCantripOptionLists(cantrip_options);
        this.character_classes.forEach((c) => {
            c.getClassPage().updateCantripOptionLists(cantrip_options);
        });
    }

    getMainClassData() {
        return this.main_class.getClassPage().getClassData();
    }

    getMainClassTab() {
        return this.main_class;
    }

    addClass(class_tab) {
        this.character_classes.push(class_tab);
    }

    removeClass(class_tab) {
        this.character_classes.filter(o => o != class_tab);
    }

    async loadSaveData() {
        emitSignal('require_class_data', {char_id: char_id});
        return new Promise((resolve) => {
            getSocket().once('sent_class_data', (save_data) => {
                const classes = save_data.classes;
                const main_class = save_data.main_class;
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
                resolve(save_data);
            });
        });
    }

    async saveClasses() {
        this.getFilteredSkills();
        await saveClassData(this.getSaveData());
    }

    getSaveData() {
        let save_dict = {classes: [], main_class: this.main_class.getClassPage().getSaveData()};
        this.character_classes.forEach((class_tab) => {
            const save_data = class_tab.getClassPage().getSaveData();
            save_dict.classes.push(save_data);
        });

        return save_dict;
    }

    getClassIDs() {
        return Object.keys(this.character_classes);
    }

    createClassTab() {
        const new_tab = new ClassTab(this);
        this.addClass(new_tab);
        new_tab.setActive();
        return new_tab;
    }

    getFilteredSkills() {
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
        let level = 0;
        level += this.main_class.getClassPage().class_level;
        this.character_classes.forEach((class_tab) => {
            const class_page = class_tab.getClassPage();
            level += class_page.class_level;
        });

        return level;
    }

    getSavingThrows() {
        const main_class_id = this.main_class.getClassPage().class_id;
        if(main_class_id == CLASSES.OPTION) {
            return [];
        }

        return PROFICIENCIES[main_class_id].saving_throws;
    }

    handleSpellBuilding() {
        this.main_class.getClassPage().handleSpellBuilding();
        this.character_classes.forEach((c) => {
            c.getClassPage().handleSpellBuilding();
        });
    }

    isInRange(num, min, max) {
        if(num >= min && num <= max) {
            return true;
        }
    }
    
    getProficiencyBonus() {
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