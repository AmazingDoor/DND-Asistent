import {bard} from './../shared/spell_lists/bard.js';
import {cleric} from './../shared/spell_lists/cleric.js';
import {druid} from './../shared/spell_lists/druid.js';
import {paladin} from './../shared/spell_lists/paladin.js';
import {ranger} from './../shared/spell_lists/ranger.js';
import {sorcerer} from './../shared/spell_lists/sorcerer.js';
import {warlock} from './../shared/spell_lists/warlock.js';
import {wizard} from './../shared/spell_lists/wizard.js';
import {calculateCharismaMod, calculateIntelligenceMod, calculateWisdomMod} from './../client_scripts/utils/character_sheet/calculators/ability_calculator.js';
import { getClassName } from '../client_scripts/utils/character_sheet/mappers/class_mapper.js';
import { getMagicSlots } from './spell_caster_slot_map.js';
import { ABILITIES, CLASSES } from './data_enums.js';
import { Client } from '../client.js';


export function getSpellData(class_name, spell_name) {
    const [cantrips, spells] = getClassSpells(class_name);
    if (cantrips === undefined || spells === undefined) {return null;}
   
    return [...spells, ...cantrips].find((spell) => spell.name === spell_name) ?? null;
}

export function getMaxSpellLevel() {
    const spell_slots = getMagicSlots(getClassName());
    const player_level = getPlayerLevel();

    const spell_slot_map_object = spell_slots.spell_slots;
    let spell_slot_map = [];
    if(spell_slot_map_object !== undefined) {
        spell_slot_map = spell_slot_map_object[player_level - 1] || [];
    }

    return spell_slot_map.length;

}

export function getClassSpells(class_name) {
    switch(class_name) {
        case "Artificer":
            return[artificer.cantrips, artificer.spells]
        case CLASSES.BARD:
            return[bard.cantrips, bard.spells]
        case CLASSES.CLERIC:
            return[cleric.cantrips, cleric.spells]
        case CLASSES.DRUID:
            return[druid.cantrips, druid.spells]
        case CLASSES.PALADIN:
            return[paladin.cantrips, paladin.spells]
        case CLASSES.RANGER:
            return[ranger.cantrips, ranger.spells]
        case CLASSES.SORCERER:
            return[sorcerer.cantrips, sorcerer.spells]
        case CLASSES.WARLOCK:
            return[warlock.cantrips, warlock.spells]
        case CLASSES.WIZARD:
            return[wizard.cantrips, wizard.spells]
        default:
            return [null, null];
    }
}

export function getSpellCastingAbilityModifier(class_name) {
    switch (class_name) {
        case CLASSES.BARD:
        case CLASSES.PALADIN:
        case CLASSES.WARLOCK:
            return "Charisma";
            break;
        case CLASSES.CLERIC:
        case CLASSES.DRUID:
        case CLASSES.RANGER:
            return "Wisdom";
            break;
        case CLASSES.WIZARD:
            return "Intelligence";
            break;
    }
}

export function getPreparedSpellCount(class_name) {
    const ability_handler = Client.Instance.ability_handler;
    const ability_modifiers = ability_handler.getCharacterAbilityModifiers();

    const player_level = parseInt(getPlayerLevel());
    switch(class_name) {
        case CLASSES.CLERIC:
        case CLASSES.DRUID:
            return player_level + parseInt(ability_modifiers[ABILITIES.WIS]);
            break;
        case CLASSES.WIZARD:
            return player_level + parseInt(ability_modifiers[ABILITIES.INT]);
            break;
        case CLASSES.PALADIN:
            console.log(ability_modifiers);
            return Math.floor(player_level / 2) + ability_modifiers[ABILITIES.CHA];
            break;
        case CLASSES.BARD:
            return spells_known.Bard[player_level - 1];
            break;
        case CLASSES.WARLOCK:
            return spells_known.Warlock[player_level - 1];
        case CLASSES.RANGER:
            return spells_known.Ranger[player_level - 1];
        case CLASSES.SORCERER:
            return spells_known.Sorcerer[player_level - 1];
        default:
        return 0;
    }
}

export function getPreparedCantripCount(class_name) {
    const player_level = getPlayerLevel();
    switch(class_name) {
        case CLASSES.CLERIC:
            return cantrips_known.Cleric[player_level - 1];
        case CLASSES.DRUID:
            return cantrips_known.Druid[player_level - 1];
        case CLASSES.WIZARD:
            return cantrips_known.Wizard[player_level - 1];
        case CLASSES.PALADIN:
            return cantrips_known.Paladin[player_level - 1];
        case CLASSES.BARD:
            return cantrips_known.Bard[player_level - 1];
        case CLASSES.WARLOCK:
            return cantrips_known.Warlock[player_level - 1];
        case CLASSES.RANGER:
            return cantrips_known.Ranger[player_level - 1];
        case CLASSES.SORCERER:
            return cantrips_known.Sorcerer[player_level - 1];
        default:
        return 0;
    }
}

function getPlayerLevel() {
    return Client.Instance.classes_handler.getCharacterLevel();
}

const spells_known = {
    Bard: [4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 15, 15, 16, 18, 19, 19, 20, 22, 22, 22],
    Warlock: [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 11, 11, 12, 12, 13, 13, 14, 14, 15, 15],
    Ranger: [0, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11],
    Sorcerer: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 20, 20, 20]
}

const cantrips_known = {
    Cleric: [3,3,3,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5],
    Druid: [2,2,2,3,3,3,3,3,3,4,4,4,4,4,4,4,4,4,4,4],
    Wizard: [3,3,3,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,5,5],
    Paladin: [],
    Bard: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    Warlock: [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4],
    Ranger: [],
    Sorcerer: [4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5]
}