import { PROFICIENCIES } from "../shared/class_proficiencies.js";
import { ABILITY_NAMES, CLASS_NAMES, CLASSES, SKILL_NAMES, SKILLS } from "../shared/data_enums.js";
import { OptionSelect } from "../shared/option_dropdown.js";
import { getMagicSlots } from "../shared/spell_caster_slot_map.js";
import { getClassSpells, getMaxSpellLevel, getPreparedCantripCount, getPreparedSpellCount, getSpellData } from "../shared/spell_data_filterer.js";
import { saveInventory } from "./save_handler.js";
import { InventoryManager } from "./utils/character_sheet/inventory_items.js";
import { updateData } from "./utils/character_sheet/page_builders/sub_builders/combat_builder.js";
import { bus, EVENTS } from "./utils/event_bus.js";

export class ClassPage {

    static SPELL_LIST_TYPES = {
        SPELL_OPTION: "SPELL_OPTION",
        SPELL: "SPELL"
    }

    static createSpellType(spell_type, spell_data=null) {
        //Create a spell object that can be pushed to this.spells array
        return {type: spell_type, data: spell_data}
    }

    constructor(classes_hanlder, update_tab_name) {
        this.chosen_skills = [];
        this.default_skills = [];
        this.class_level = 1;
        this.spells = [];
        this.cantrips = [];
        this.use_spell_book = false;
        this.concentration = '';
        this.saving_throws = [];
        this.class_id = CLASSES.OPTION;
        this.updateTabName = update_tab_name;
        this.classes_hanlder = classes_hanlder;

        this.linked_spell_options = [];
        this.linked_cantrip_options = [];

        const handle_spell_building_subscriptions = [EVENTS.CLASS_LEVEL_CHANGED];
        bus.subscribeToEvents(handle_spell_building_subscriptions, () => {this.handleSpellBuilding();});

        this.main_div = document.createElement('div');
        document.querySelector("#class-pages").appendChild(this.main_div);

        this.main_div.classList.add('hidden');

        this.createMainContainers();
        this.createSelectClassButton();


    }

    setPageVisible(b) {
        if(b) {
            this.main_div.classList.remove('hidden');
        } else {
            this.main_div.classList.add('hidden');
        }
    }

    resetPage() {
        this.spells = [];
        this.cantrips = [];
        this.chosen_skills = [];
        this.default_skills = [];
        this.saving_throws = [];
        this.class_level = 1;
        this.class_id = CLASSES.OPTION;

        this.linked_spell_options = [];
        this.linked_cantrip_options = [];
    }

    getSpellsData() {
        //return the array of {type: SPELL_LIST_TYPE, data: spell_data}
        return this.spells;
    }

    createMainContainers() {
        //Creates main containers for building the page
        this.basic_class_data_container = document.createElement('div');
        this.hit_die_container = document.createElement('div');
        this.saving_throw_container = document.createElement('div');
        this.spell_container = document.createElement('div');
        this.cantrip_container = document.createElement('div');
        this.weapon_proficiency_container = document.createElement('div');
        this.armor_proficiency_container = document.createElement('div');
        this.tool_container = document.createElement('div');
        this.skill_container = document.createElement('div');

        [this.basic_class_data_container, this.hit_die_container, this.saving_throw_container, this.spell_container, this.cantrip_container, this.weapon_proficiency_container,
            this.armor_proficiency_container, this.tool_container, this.skill_container
        ].forEach((container) => {this.main_div.appendChild(container);});
        
        this.select_class_container = document.createElement('div');
        this.basic_class_data_container.appendChild(this.select_class_container);

        this.class_level_container = document.createElement('div');
        this.basic_class_data_container.appendChild(this.class_level_container);

    }

    getClassData() {
        //return the default class data of the current class
        return PROFICIENCIES[this.class_id];
    }

    getClassPreparedSpellCount() {
        //returns the number of spells the current class can prepare at the current class level
        return getPreparedSpellCount(this.class_id, this.class_level);
    }

    getClassPreparedCantripCount() {
        //returns the number of cantrips the ccurrent class can prepare at the current class level
        return getPreparedCantripCount(this.class_id, this.class_level);
    }

    ensureSpellArrayLength() {
        /*Make sure the spell array is the right size*/
        const array_size = this.getClassPreparedSpellCount();
        if(this.spells.length < array_size) {
            while (this.spells.length < array_size) {
                this.spells.push(ClassPage.createSpellType(ClassPage.SPELL_LIST_TYPES.SPELL_OPTION));
            }
        }
        else if(this.spells.length > array_size) {
            this.spells.length = array_size;
        }
    }

    ensureCantripArrayLength() {
        /*make sure the cantrip array is the right size*/
        const array_size = this.getClassPreparedCantripCount();
        if(this.spells.length < array_size) {
            while (this.cantrips.length < array_size) {
                this.cantrips.push(ClassPage.createSpellType(ClassPage.SPELL_LIST_TYPES.SPELL_OPTION))
            }
        }
        else if(this.cantrips.length > array_size) {
            this.cantrips.length = array_size;
        }
    }

    async classOptionSelected(value) {
        //runs when a class is selected
        this.resetPage();
        let tab_name_text = value.getOptionValue();
        this.updateTabName?.(tab_name_text);
        this.class_id = value.getOptionID();

        this.classes_hanlder.setMaxSpellSlots();
        this.classes_hanlder.setMaxPactMagicSlots();

        const prepared_spell_count = this.getClassPreparedSpellCount();
        for(let i = 0; i < prepared_spell_count; i++) {
            const spell_option = ClassPage.createSpellType(ClassPage.SPELL_LIST_TYPES.SPELL_OPTION);
            this.spells.push(spell_option);
        }
        
        const prepared_cantrip_count = this.getClassPreparedCantripCount();
        for(let i = 0; i < prepared_cantrip_count; i++) {
            const cantrip_option = ClassPage.createSpellType(ClassPage.SPELL_LIST_TYPES.SPELL_OPTION);
            this.cantrips.push(cantrip_option);
        }

        this.buildCharacterClass();
        if(this.classes_hanlder.getMainClassTab().getClassPage() == this) {
            InventoryManager.instance.setDefaultClassData();
        }
        await this.classes_hanlder.saveClasses();
        await saveInventory();
        bus.publish(EVENTS.CLASS_CHANGED);

    }

    buildCharacterClass() {
        this.buildClassStatSection();
    }

    handleSpellBuilding() {
        //Use ClassesHandler instead to ensure all classes update
        if(this.class_id != CLASSES.WIZARD) {
            this.buildSpellSection();
        } else {
            this.buildWizardSpellSection();
        }
        updateData();
    }

    buildWizardSpellSection() {
        /*
            -Builds the spell section for the wizard class
            -This is to allow for players to select spells from spell books rather than prepareing them like other classes
        */
        console.warn("Wizard Spell Section Not Implemented");
    }

    buildSpellSection() {
        /*Build spell section of every class the prepares spells normally*/
        //Get spells slot count for each character level (spells and cantrips)
        const player_level = this.classes_hanlder.getCharacterLevel();

        //spells slot count of spells only
        const spell_slot_map_object = this.classes_hanlder.max_spell_slots.spell_slots;
        let spell_slot_map = [];
        let cantrip_slot_map = [];
        if(spell_slot_map_object !== undefined) {
            //Spell slot count for the player level
            spell_slot_map = spell_slot_map_object[player_level - 1] || [];

            //Cantrip slot count for the player level
            cantrip_slot_map = spell_slot_map_object[player_level - 1] || [];
        }

        const max_spell_level = spell_slot_map.length;
        this.buildSpells();
        this.buildCantrips();
    }

    buildSpells() {
        /*create the spell options on the class page*/
        this.spell_container.innerHTML = '';
        //get cantrip and spell options
        let [a, b] = getClassSpells(this.class_id);
        this.spell_option_array = b;
        this.cantrip_option_array = a;

        //number of spells that can be prepared
        const prepared_spell_count = this.getClassPreparedSpellCount();
        const inner_spell_container = document.createElement('div');
        inner_spell_container.classList.add("spell-container");
        this.spell_container.appendChild(inner_spell_container);

        const current_spells = this.classes_hanlder.getSelectedSpells();
        const spells_available_at_level = this.getAvailableSpellsAtLevel();

        const spell_options = spells_available_at_level.filter(spell_option_dict => !current_spells.some(chosen_spell => spell_option_dict.name == chosen_spell.data.name))
        .map((spell_dict) => ({id: spell_dict.name, value: spell_dict.name}));

        this.spells.forEach((spell, e) => {
            let spell_text = "Select Spell";
            if(spell.type !== ClassPage.SPELL_LIST_TYPES.SPELL_OPTION) {
                const spell_data = spell.data;
                spell_text = spell_data.name;
            }
            const spell_option = new OptionSelect(spell_options, async (option) => await this.onSpellSelected(option, e), spell_text);
            spell_option.addTo(inner_spell_container);
            this.linked_spell_options.push(spell_option);
        });

    }

    buildCantrips() {
        /*create the cantrip options on the class page*/
        this.cantrip_container.innerHTML = '';

        //get cantrip and spell options

        const prepared_cantrip_count = this.getClassPreparedCantripCount();
        const inner_cantrip_container = document.createElement('div');
        inner_cantrip_container.classList.add("spell-container");
        this.cantrip_container.appendChild(inner_cantrip_container);

        const current_cantrips = this.classes_hanlder.getSelectedCantrips();

        let cantrip_options = [];
        if(this.cantrip_option_array !== null) {
            cantrip_options = this.cantrip_option_array.filter((cantrip_option_dict) => !current_cantrips.some(chosen_cantrip => cantrip_option_dict.name == chosen_cantrip.data.name))
            .map((cantrip_dict) => ({id: cantrip_dict.name, value: cantrip_dict.name}));
        }

        for(let e = 0; e < prepared_cantrip_count; e++) {
            let cantrip_text = "Select Cantrip";
            if(this.cantrips.length > 0) {
                if(this.cantrips[e] !== undefined) {
                    if(this.cantrips[e].type !== ClassPage.SPELL_LIST_TYPES.SPELL_OPTION) {
                        cantrip_text = this.cantrips[e].data.name;
                    }
                }
            }
            const cantrip_option = new OptionSelect(cantrip_options, async (option) => await this.onCantripSelected(option, e), cantrip_text);
            cantrip_option.addTo(inner_cantrip_container);
            this.linked_cantrip_options.push(cantrip_option);
        }
    }

    async onSpellSelected(option, e) {
        /*runs when a spell gets selected */
        const option_id = option.option_id;
        const spell_data = getSpellData(this.class_id, option_id);
        const spell = ClassPage.createSpellType(ClassPage.SPELL_LIST_TYPES.SPELL, spell_data);
        this.spells[e] = spell;

        this.classes_hanlder.updateSpellOptions();

        await this.classes_hanlder.saveClasses();
        bus.publish(EVENTS.SPELL_PREPARED);
    }

    async onCantripSelected(option, e) {
        /*runs when a cantrip gets selected*/
        const option_id = option.option_id;
        const cantrip_data = getSpellData(this.class_id, option_id);
        const cantrip = ClassPage.createSpellType(ClassPage.SPELL_LIST_TYPES.SPELL, cantrip_data);
        this.cantrips[e] = cantrip;

        this.classes_hanlder.updateCantripOptions();

        await this.classes_hanlder.saveClasses();
        bus.publish(EVENTS.CANTRIP_PREPARED);
    }

    getAvailableSpellsAtLevel() {
        /*return all class spells available at current level*/
        const max_spell_level = getMaxSpellLevel(this.class_id, this.class_level);
        if(this.spell_option_array !== null) {
            return this.spell_option_array.filter(spell_data => spell_data.level <= max_spell_level);
        }
        return [];
    }

    updateSpellOptionLists() {
        /*update the options of all the spells on the page so the same spell can not be selected twice*/
        const current_spells = this.classes_hanlder.getSelectedSpells();
        const spell_options_at_level = this.getAvailableSpellsAtLevel();

        const spell_options = spell_options_at_level.filter(spell_option_dict => !current_spells.some(selected_spell => (selected_spell.data.name == spell_option_dict.name)))
        .map((spell_dict) => ({id: spell_dict.name, value: spell_dict.name}));

        this.linked_spell_options.forEach((option) => {
            option.setOptions(spell_options);
        });
    }

    updateCantripOptionList() {
        /*update the options of all the cantirps on the page so the same cantrip can not be selected twice*/
        const current_cantrips = this.classes_hanlder.getSelectedCantrips();

        let cantrip_options = [];
        if(this.cantrip_option_array !== null) {
            cantrip_options = this.cantrip_option_array.filter(cantrip_option_dict => !current_cantrips.some(selected_cantrip => selected_cantrip.data.name == cantrip_option_dict.name))
            .map((cantrip_dict) => ({id: cantrip_dict.name, value: cantrip_dict.name}));
        }

        this.linked_cantrip_options.forEach((option) => {
            option.setOptions(cantrip_options);
        });
    }

    buildClassStatSection() {
        /*build the section containing the class stats*/
        const class_data = this.getClassData();
        if(class_data == null) {return;}

        this.class_level_container.innerHTML = "";
        const class_level_input = document.createElement('input');
        class_level_input.type = "number";
        class_level_input.value = this.class_level;
        class_level_input.addEventListener("change", async (event) => {
            this.class_level = Number(event.target.value);
            this.ensureSpellArrayLength();
            this.ensureCantripArrayLength();
            this.classes_hanlder.setMaxSpellSlots();
            this.classes_hanlder.setMaxPactMagicSlots();
            await this.classes_hanlder.saveClasses();
            bus.publish(EVENTS.CLASS_LEVEL_CHANGED);
        });

        this.class_level_container.appendChild(class_level_input);


        const saving_throw_ids = class_data.saving_throws;
        const weapon_proficiencies = class_data.weapons.proficiencies;
        const armor_proficiencies = class_data.armor.proficiencies;
        const tools = class_data.tools;
        const skill_option_count = class_data.skills[0];
        
        //add skill options to skills array
        for(let i = 0; i < skill_option_count; i++) {
            if(this.chosen_skills.length < i + 1) {
                this.chosen_skills.push(SKILLS.OPTION);
            }
        }
        const skill_option_ids = class_data.skills[1];

        const hit_die = class_data.hit_die;

        this.createSelectClassButton();
        this.createHitDie(hit_die);
        this.createSavingThrows(saving_throw_ids);
        this.createWeaponProficiencies(weapon_proficiencies);
        this.createArmorProficiencies(armor_proficiencies);
        this.createTools(tools);
        this.createSkillSections(skill_option_ids);
    }

    createSelectClassButton() {
        this.select_class_container.textContent = "";
        let class_options = Object.keys(CLASSES).map((class_id) => ({id: class_id, value: CLASS_NAMES[class_id]}));

        const class_dropdown = new OptionSelect(class_options, (option) => this.classOptionSelected(option), CLASS_NAMES[this.class_id]);
        class_dropdown.addTo(this.select_class_container);
    }

    createHitDie(hit_die) {
        this.hit_die_container.textContent = "";

        const level_1_container = document.createElement('div');
        this.hit_die_container.appendChild(level_1_container);

        const higher_level_container = document.createElement('div');
        this.hit_die_container.appendChild(higher_level_container);

        const hit_die_text = document.createElement('p');
        const level_1_text = document.createElement('p');
        const higher_level_text = document.createElement('p');

        hit_die_text.textContent = hit_die.number + " d" + hit_die.class;
        level_1_text.textContent = hit_die.level_1;
        higher_level_text.textContent = hit_die.higher_level;

        this.hit_die_container.appendChild(hit_die_text);
        level_1_container.appendChild(level_1_text);
        higher_level_container.appendChild(higher_level_text);

    }

    createSavingThrows(saving_throw_ids) {
        this.saving_throw_container.textContent = "";

        const saving_throw_text = document.createElement('p');
        this.saving_throw_container.appendChild(saving_throw_text);

        const count = saving_throw_ids.length;
        let str = '';
        for(let i = 0; i < count; i++) {
            str = str + ABILITY_NAMES[saving_throw_ids[i]];
            if(i < count - 1) {
                str = str + ", ";
            }
        }
        saving_throw_text.textContent = str;
    }

    createWeaponProficiencies(weapon_proficiencies) {
        this.weapon_proficiency_container.textContent = "";

        const weapon_proficiencies_text = document.createElement('p');
        this.weapon_proficiency_container.appendChild(weapon_proficiencies_text);

        const count = weapon_proficiencies.length;

        let str = '';
        for(let i = 0; i < count; i++) {
            str = str + weapon_proficiencies[i];
            if(i < count - 1) {
                str = str + ', ';
            }
        }
        weapon_proficiencies_text.textContent = str;
    }

    createArmorProficiencies(armor_proficiencies) {
        this.armor_proficiency_container.textContent = "";

        const armor_proficiencies_text = document.createElement('p');
        this.armor_proficiency_container.appendChild(armor_proficiencies_text);
        
        const count = armor_proficiencies.length;
        let str = '';
        for (let i = 0; i < length; i++) {
            str = str + armor_proficiencies[i];
            if(i < count - 1) {
                str = str + ', ';
            }
        }
        armor_proficiencies_text.textContent = str;
    }

    createTools(tools) {
        this.tool_container.textContent = "";

        const tool_text = document.createElement('p');
        this.tool_container.appendChild(tool_text);

        const count = tools.length;
        let str = '';
        for (let i = 0; i < length; i++) {
            str = str + tools[i];
            if(i < count - 1) {
                str = str + ', ';
            }
        }
        tool_text.textContent = str;
    }

    async selectedSkill(skill_option, option_select_id) {
        const skill_id = skill_option.getOptionID();
        this.chosen_skills[option_select_id] = skill_id;
        bus.publish(EVENTS.CLASS_SKILL_SELECTED);
        await this.classes_hanlder.saveClasses();
    }

    createSkillSections(skill_ids) {
       this.skill_container.textContent = "";
        const skill_options = skill_ids.map((skill_id) => ({id: skill_id, value: SKILL_NAMES[skill_id]}));
        

        const chosen_skill_names = [];

        this.chosen_skills.forEach((skill_option, i) => {
            let skill_div = new OptionSelect(skill_options, (skill_option) => {this.selectedSkill(skill_option, i);}, SKILL_NAMES[skill_option]);
            skill_div.addTo(this.skill_container);
        });
    }

    getSaveData() {
        let dict = {
            class_id: this.class_id,
            class_level: this.class_level,
            chosen_skills: this.chosen_skills, 
            default_skills: this.default_skills,
            spells: this.spells,
            cantrips: this.cantrips,
            use_spell_book: this.use_spell_book,
            concentration: this.concentration};
        
        return dict;
    }

    getClassID() {
        return this.class_id;
    }

    loadSaveData(dict) {
        this.class_id = dict.class_id;
        this.class_level = dict.class_level;
        this.chosen_skills = dict.chosen_skills;
        this.default_skills = dict.default_skills;
        this.spells = dict.spells;
        this.cantrips = dict.cantrips;
        this.use_spell_book = dict.use_spell_book;
        this.concentration = dict.concentration;
        this.updateTabName(CLASS_NAMES[this.class_id]);
        this.buildCharacterClass();
    }
}