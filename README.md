# MMO Builder

This project is a tool for helping to build out assets for a web-based MMO RPG like Rising Era. It should take in PNG files as input which are sprite maps of weapons, armor, and/or enemies in a grid layout. We should be able to define the frameWidth, frameHeight, and column count for that sprite map. Then the application should allow you to iterate over the frames and define attributes of the individual items. Those attributes should be `id`, `frameIndex`, `type`, `name`, `race`, `iclass`, `cost`, `effect`, `agility_requirements`, `strength_requirements`, `level_requirements`, `socket_count`

Example output file:

```json
{
  "id": "axes_v1",
  "image": "/cdn/Axe_Items.png",
  "frameWidth": 64,
  "frameHeight": 64,
  "columns": 20,
  "axes": [
    {
      "id": "battle_axe_gold",
      "atlas": "axes_v1",
      "frameIndex": 73,
      "type": "",
      "name": "",
      "race": "",
      "iclass": "",
      "cost": "",
      "effect": "",
      "agil_req": "",
      "str_req": "",
      "dex_req": "",
      "int_req": "",
      "wis_req": "",
      "con_req": "",
      "cha_req": "",
      "lvl_req": "",
      "scoket_count": ""
    }
  ]
}
```

The project should be electron based. saving the project should output the json files in a location of the user's choice.
