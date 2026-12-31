from utils.safe_json import safe_write_json, safe_read_json
import os
import copy

def ensureExsistingFiles(PLAYERS_FOLDER, char_id, name):
    base_path = f"{PLAYERS_FOLDER}\\{char_id}"
    basic_data_path = f"{base_path}\\basic_data.json"
    abilities_path = f"{base_path}\\abilities.json"
    class_data_path = f"{base_path}\\class_data.json"
    race_data_path = f"{base_path}\\race_data.json"
    messages_path = f"{base_path}\\messages.json"
    inventory_path = f"{base_path}\\inventory.json"

    if not os.path.exists(base_path):
        os.mkdir(base_path)

    if not os.path.exists(basic_data_path):
        open(basic_data_path, "w").close()

    if not os.path.exists(abilities_path):
        open(abilities_path, "w").close()

    if not os.path.exists(class_data_path):
        open(class_data_path, "w").close()

    if not os.path.exists(race_data_path):
        open(race_data_path, "w").close()

    if not os.path.exists(messages_path):
        open(messages_path, "w").close()

    if not os.path.exists(inventory_path):
        open(inventory_path, "w").close()
    ensureBasicData(basic_data_path, name)
    ensureAbilitiesData(abilities_path)
    ensureClassData(class_data_path)
    ensureRaceData(race_data_path)
    ensureMessages(messages_path)
    ensureInventory(inventory_path)

def ensureAbilitiesData(file_path):
    ability_check = ["str_num", "dex_num", "con_num",
                     "int_num", "wis_num", "cha_num"]
    base_data = safe_read_json(file_path)
    data = copy.deepcopy(base_data)

    if "abilities" not in data:
        data["abilities"] = {}
    abilities = data.get('abilities')
    for ability in ability_check:
        if (ability not in abilities):
            abilities[ability] = "0"

    if (data != base_data):
        safe_write_json(data, file_path)

def ensureRaceData(file_path):
    base_data = safe_read_json(file_path)
    data = copy.deepcopy(base_data)

    if "race_id" not in data:
        data["race_id"] = ""
    if "skills" not in data:
        data["skills"] = []
    if "abilities" not in data:
        data["abilities"] = []
    if "languages" not in data:
        data["languages"] = []

    if(data != base_data):
        safe_write_json(data, file_path)

def ensureBasicData(file_path, name):
    base_data = safe_read_json(file_path)
    data = copy.deepcopy(base_data)
    if "name" not in data:
        data["name"] = name
    if "imgs" not in data:
        data["imgs"] = []
    if "health" not in data:
        data["health"] = 0
    if "armor_class" not in data:
        data["armor_class"] = 0
    if "max_health" not in data:
        data["max_health"] = 0
    if "states_text" not in data:
        data["states_text"] = ""
    if "speed" not in data:
        data["speed"] = 0
    if "initiative_modifier" not in data:
        data["initiative_modifier"] = 0

    if(base_data != data):
        safe_write_json(data, file_path)

def ensureClassData(file_path):
    base_data = safe_read_json(file_path)
    data = copy.deepcopy(base_data)

    if "classes" not in data:
        data["classes"] = []
    if "main_class" not in data:
        data["main_class"] = {
            "class_id": "OPTION",
            "class_level": 1,
            "chosen_skills": [],
            "default_skills": [],
            "spells": [],
            "cantrips": [],
            "use_spell_book": [],
        }
    if "spell_slots_used" not in data:
        data["spell_slots_used"] = []
    if "concentration" not in data:
        data["concentration"] = ""
    if "pact_magic_slots_used" not in data:
        data["pact_magic_slots_used"] = []

    '''if "class_id" not in data:
        data["class_id"] = ''
    if "chosen_skills" not in data:
        data["chosen_skills"] = [0, []]
    if "default_skills" not in data:
        data["default_skills"] = [0, []]
    if "spells" not in data:
        data["spells"] = []
    if "cantrips" not in data:
        data["cantrips"] = []
    if "use_spell_book" not in data:
        data["use_spell_book"] = False
    if "concentration" not in data:
        data["concentration"] = None'''

    if(data != base_data):
        safe_write_json(data, file_path)


def ensureMessages(file_path):
    base_data = safe_read_json(file_path)
    data = copy.deepcopy(base_data)

    if "messages" not in data:
        data["messages"] = []

    if(data != base_data):
        safe_write_json(data, file_path)

def ensureInventory(file_path):
    base_data = safe_read_json(file_path)
    data = copy.deepcopy(base_data)

    if "inventory" not in data:
        data["inventory"] = {}

    inventory = data["inventory"]

    if "currency" not in data:
        data["currency"] = []
    if "remove_amount" not in data or data["remove_amount"] is None:
        data["remove_amount"] = True
    if "inv" not in inventory:
        inventory["inv"] = []
    if "weapon" not in inventory:
        inventory["weapon"] = []
    if "armor" not in inventory:
        inventory["armor"] = []
    if "mount" not in inventory:
        inventory["mount"] = []

    if(data != base_data):
        safe_write_json(data, file_path)