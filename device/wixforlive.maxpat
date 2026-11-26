{
  "patcher": {
    "fileversion": 1,
    "appversion": {
      "major": 8,
      "minor": 6,
      "revision": 3,
      "architecture": "x64",
      "modernui": 1
    },
    "rect": [
      0.0,
      0.0,
      1000.0,
      530.0
    ],
    "gridsize": [
      15.0,
      15.0
    ],
    "classnamespace": "box",
    "boxes": [
      {
        "box": {
          "id": "plugin",
          "maxclass": "newobj",
          "text": "plugin~",
          "numinlets": 0,
          "numoutlets": 2,
          "outlettype": [
            "signal",
            "signal"
          ],
          "patching_rect": [
            20.0,
            20.0,
            70.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "sum",
          "maxclass": "newobj",
          "text": "+~",
          "numinlets": 2,
          "numoutlets": 1,
          "outlettype": [
            "signal"
          ],
          "patching_rect": [
            120.0,
            20.0,
            40.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "mono",
          "maxclass": "newobj",
          "text": "*~ 0.5",
          "numinlets": 2,
          "numoutlets": 1,
          "outlettype": [
            "signal"
          ],
          "patching_rect": [
            190.0,
            20.0,
            55.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "out",
          "maxclass": "newobj",
          "text": "plugout~",
          "numinlets": 2,
          "numoutlets": 0,
          "outlettype": [],
          "patching_rect": [
            20.0,
            70.0,
            70.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "svf_bass",
          "maxclass": "newobj",
          "text": "svf~ 250 0.7",
          "numinlets": 3,
          "numoutlets": 3,
          "outlettype": [
            "signal",
            "signal",
            "signal"
          ],
          "patching_rect": [
            280.0,
            10.0,
            100.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "svf_mid",
          "maxclass": "newobj",
          "text": "svf~ 900 0.6",
          "numinlets": 3,
          "numoutlets": 3,
          "outlettype": [
            "signal",
            "signal",
            "signal"
          ],
          "patching_rect": [
            280.0,
            55.0,
            100.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "svf_treble",
          "maxclass": "newobj",
          "text": "svf~ 2500 0.7",
          "numinlets": 3,
          "numoutlets": 3,
          "outlettype": [
            "signal",
            "signal",
            "signal"
          ],
          "patching_rect": [
            280.0,
            100.0,
            100.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "abs_bass",
          "maxclass": "newobj",
          "text": "abs~",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            "signal"
          ],
          "patching_rect": [
            410.0,
            10.0,
            45.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "slide_bass",
          "maxclass": "newobj",
          "text": "slide~ 15 250",
          "numinlets": 3,
          "numoutlets": 1,
          "outlettype": [
            "signal"
          ],
          "patching_rect": [
            475.0,
            10.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "snap_bass",
          "maxclass": "newobj",
          "text": "snapshot~",
          "numinlets": 2,
          "numoutlets": 1,
          "outlettype": [
            "float"
          ],
          "patching_rect": [
            580.0,
            10.0,
            70.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "abs_mid",
          "maxclass": "newobj",
          "text": "abs~",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            "signal"
          ],
          "patching_rect": [
            410.0,
            55.0,
            45.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "slide_mid",
          "maxclass": "newobj",
          "text": "slide~ 15 250",
          "numinlets": 3,
          "numoutlets": 1,
          "outlettype": [
            "signal"
          ],
          "patching_rect": [
            475.0,
            55.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "snap_mid",
          "maxclass": "newobj",
          "text": "snapshot~",
          "numinlets": 2,
          "numoutlets": 1,
          "outlettype": [
            "float"
          ],
          "patching_rect": [
            580.0,
            55.0,
            70.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "abs_treble",
          "maxclass": "newobj",
          "text": "abs~",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            "signal"
          ],
          "patching_rect": [
            410.0,
            100.0,
            45.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "slide_treble",
          "maxclass": "newobj",
          "text": "slide~ 15 250",
          "numinlets": 3,
          "numoutlets": 1,
          "outlettype": [
            "signal"
          ],
          "patching_rect": [
            475.0,
            100.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "snap_treble",
          "maxclass": "newobj",
          "text": "snapshot~",
          "numinlets": 2,
          "numoutlets": 1,
          "outlettype": [
            "float"
          ],
          "patching_rect": [
            580.0,
            100.0,
            70.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "metro",
          "maxclass": "newobj",
          "text": "metro 40",
          "numinlets": 2,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            410.0,
            150.0,
            65.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "trig",
          "maxclass": "newobj",
          "text": "t b b b",
          "numinlets": 1,
          "numoutlets": 3,
          "outlettype": [
            "",
            "",
            ""
          ],
          "patching_rect": [
            480.0,
            150.0,
            65.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "pack",
          "maxclass": "newobj",
          "text": "pack f f f",
          "numinlets": 3,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            680.0,
            55.0,
            80.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "bonk",
          "maxclass": "newobj",
          "text": "bonk~",
          "numinlets": 1,
          "numoutlets": 4,
          "outlettype": [
            "",
            "float",
            "float",
            "float"
          ],
          "patching_rect": [
            280.0,
            150.0,
            60.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "loadbang",
          "maxclass": "newobj",
          "text": "loadbang",
          "numinlets": 0,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            300.0,
            190.0,
            65.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "start",
          "maxclass": "message",
          "text": "1",
          "numinlets": 2,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            370.0,
            190.0,
            30.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "node",
          "maxclass": "newobj",
          "text": "node.script node/main.js @autostart 1",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            790.0,
            20.0,
            190.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "pre_levels",
          "maxclass": "newobj",
          "text": "prepend levels",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            680.0,
            90.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "pre_beat",
          "maxclass": "newobj",
          "text": "prepend beat",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            450.0,
            190.0,
            80.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "lbl_brightness",
          "maxclass": "comment",
          "text": "Brightness",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            40.0,
            235.0,
            100.0,
            18.0
          ]
        }
      },
      {
        "box": {
          "id": "ctl_brightness",
          "maxclass": "live.dial",
          "numinlets": 1,
          "numoutlets": 2,
          "outlettype": [
            "",
            "float"
          ],
          "parameter_enable": 1,
          "patching_rect": [
            40.0,
            253.0,
            55.0,
            55.0
          ],
          "varname": "brightness",
          "annotation_name": "Brightness",
          "saved_attribute_attributes": {
            "valueof": {
              "parameter_longname": "Brightness",
              "parameter_mmin": 0.0,
              "parameter_mmax": 100.0,
              "parameter_unitstyle": 0
            }
          }
        }
      },
      {
        "box": {
          "id": "pre_brightness",
          "maxclass": "newobj",
          "text": "prepend brightness",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            48.0,
            312.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "lbl_reaction",
          "maxclass": "comment",
          "text": "Reaction",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            152.0,
            235.0,
            100.0,
            18.0
          ]
        }
      },
      {
        "box": {
          "id": "ctl_reaction",
          "maxclass": "live.dial",
          "numinlets": 1,
          "numoutlets": 2,
          "outlettype": [
            "",
            "float"
          ],
          "parameter_enable": 1,
          "patching_rect": [
            152.0,
            253.0,
            55.0,
            55.0
          ],
          "varname": "reaction",
          "annotation_name": "Reaction",
          "saved_attribute_attributes": {
            "valueof": {
              "parameter_longname": "Reaction",
              "parameter_mmin": 0.0,
              "parameter_mmax": 200.0,
              "parameter_unitstyle": 0
            }
          }
        }
      },
      {
        "box": {
          "id": "pre_reaction",
          "maxclass": "newobj",
          "text": "prepend reaction",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            160.0,
            312.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "lbl_fade",
          "maxclass": "comment",
          "text": "Fade",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            264.0,
            235.0,
            100.0,
            18.0
          ]
        }
      },
      {
        "box": {
          "id": "ctl_fade",
          "maxclass": "live.dial",
          "numinlets": 1,
          "numoutlets": 2,
          "outlettype": [
            "",
            "float"
          ],
          "parameter_enable": 1,
          "patching_rect": [
            264.0,
            253.0,
            55.0,
            55.0
          ],
          "varname": "fade",
          "annotation_name": "Fade",
          "saved_attribute_attributes": {
            "valueof": {
              "parameter_longname": "Fade",
              "parameter_mmin": 20.0,
              "parameter_mmax": 2000.0,
              "parameter_unitstyle": 0
            }
          }
        }
      },
      {
        "box": {
          "id": "pre_fade",
          "maxclass": "newobj",
          "text": "prepend fade",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            272.0,
            312.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "lbl_beatFlash",
          "maxclass": "comment",
          "text": "Beat flash",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            376.0,
            235.0,
            100.0,
            18.0
          ]
        }
      },
      {
        "box": {
          "id": "ctl_beatFlash",
          "maxclass": "live.dial",
          "numinlets": 1,
          "numoutlets": 2,
          "outlettype": [
            "",
            "float"
          ],
          "parameter_enable": 1,
          "patching_rect": [
            376.0,
            253.0,
            55.0,
            55.0
          ],
          "varname": "beatFlash",
          "annotation_name": "Beat flash",
          "saved_attribute_attributes": {
            "valueof": {
              "parameter_longname": "Beat flash",
              "parameter_mmin": 0.0,
              "parameter_mmax": 100.0,
              "parameter_unitstyle": 0
            }
          }
        }
      },
      {
        "box": {
          "id": "pre_beatFlash",
          "maxclass": "newobj",
          "text": "prepend beatFlash",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            384.0,
            312.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "lbl_floor",
          "maxclass": "comment",
          "text": "Floor",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            488.0,
            235.0,
            100.0,
            18.0
          ]
        }
      },
      {
        "box": {
          "id": "ctl_floor",
          "maxclass": "live.dial",
          "numinlets": 1,
          "numoutlets": 2,
          "outlettype": [
            "",
            "float"
          ],
          "parameter_enable": 1,
          "patching_rect": [
            488.0,
            253.0,
            55.0,
            55.0
          ],
          "varname": "floor",
          "annotation_name": "Floor",
          "saved_attribute_attributes": {
            "valueof": {
              "parameter_longname": "Floor",
              "parameter_mmin": 0.0,
              "parameter_mmax": 50.0,
              "parameter_unitstyle": 0
            }
          }
        }
      },
      {
        "box": {
          "id": "pre_floor",
          "maxclass": "newobj",
          "text": "prepend floor",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            496.0,
            312.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "lbl_hue",
          "maxclass": "comment",
          "text": "Hue",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            600.0,
            235.0,
            100.0,
            18.0
          ]
        }
      },
      {
        "box": {
          "id": "ctl_hue",
          "maxclass": "live.dial",
          "numinlets": 1,
          "numoutlets": 2,
          "outlettype": [
            "",
            "float"
          ],
          "parameter_enable": 1,
          "patching_rect": [
            600.0,
            253.0,
            55.0,
            55.0
          ],
          "varname": "hue",
          "annotation_name": "Hue",
          "saved_attribute_attributes": {
            "valueof": {
              "parameter_longname": "Hue",
              "parameter_mmin": 0.0,
              "parameter_mmax": 360.0,
              "parameter_unitstyle": 0
            }
          }
        }
      },
      {
        "box": {
          "id": "pre_hue",
          "maxclass": "newobj",
          "text": "prepend hue",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            608.0,
            312.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "lbl_palette",
          "maxclass": "comment",
          "text": "Palette",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            40.0,
            345.0,
            100.0,
            18.0
          ]
        }
      },
      {
        "box": {
          "id": "ctl_palette",
          "maxclass": "umenu",
          "numinlets": 1,
          "numoutlets": 3,
          "outlettype": [
            "int",
            "",
            ""
          ],
          "items": [
            "Spectrum",
            "Mono",
            "Amber"
          ],
          "patching_rect": [
            40.0,
            363.0,
            100.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "pre_palette",
          "maxclass": "newobj",
          "text": "prepend palette",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            48.0,
            422.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "lbl_bands",
          "maxclass": "comment",
          "text": "Bands",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            152.0,
            345.0,
            100.0,
            18.0
          ]
        }
      },
      {
        "box": {
          "id": "ctl_bands",
          "maxclass": "umenu",
          "numinlets": 1,
          "numoutlets": 3,
          "outlettype": [
            "int",
            "",
            ""
          ],
          "items": [
            "Low to High",
            "High to Low",
            "Global"
          ],
          "patching_rect": [
            152.0,
            363.0,
            100.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "pre_bands",
          "maxclass": "newobj",
          "text": "prepend bands",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            160.0,
            422.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "lbl_white",
          "maxclass": "comment",
          "text": "White LEDs",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            264.0,
            345.0,
            100.0,
            18.0
          ]
        }
      },
      {
        "box": {
          "id": "ctl_whiteLeds",
          "maxclass": "live.toggle",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            "int"
          ],
          "parameter_enable": 1,
          "patching_rect": [
            272.0,
            363.0,
            24.0,
            24.0
          ],
          "varname": "whiteLeds",
          "annotation_name": "White LEDs",
          "saved_attribute_attributes": {
            "valueof": {
              "parameter_longname": "White LEDs",
              "parameter_mmin": 0.0,
              "parameter_mmax": 1.0,
              "parameter_unitstyle": 0
            }
          }
        }
      },
      {
        "box": {
          "id": "pre_whiteLeds",
          "maxclass": "newobj",
          "text": "prepend whiteLeds",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            272.0,
            422.0,
            100.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "lbl_on",
          "maxclass": "comment",
          "text": "Lights",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            376.0,
            345.0,
            100.0,
            18.0
          ]
        }
      },
      {
        "box": {
          "id": "ctl_on",
          "maxclass": "live.toggle",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            "int"
          ],
          "parameter_enable": 1,
          "patching_rect": [
            384.0,
            363.0,
            24.0,
            24.0
          ],
          "varname": "on",
          "annotation_name": "Lights",
          "saved_attribute_attributes": {
            "valueof": {
              "parameter_longname": "Lights",
              "parameter_mmin": 0.0,
              "parameter_mmax": 1.0,
              "parameter_unitstyle": 0
            }
          }
        }
      },
      {
        "box": {
          "id": "pre_on",
          "maxclass": "newobj",
          "text": "prepend on",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            384.0,
            422.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "lbl_scan",
          "maxclass": "comment",
          "text": "Scan network",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            488.0,
            345.0,
            100.0,
            18.0
          ]
        }
      },
      {
        "box": {
          "id": "ctl_scan",
          "maxclass": "live.button",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            "int"
          ],
          "patching_rect": [
            496.0,
            363.0,
            24.0,
            24.0
          ],
          "annotation_name": "Scan network"
        }
      },
      {
        "box": {
          "id": "pre_scan",
          "maxclass": "newobj",
          "text": "prepend scan",
          "numinlets": 1,
          "numoutlets": 1,
          "outlettype": [
            ""
          ],
          "patching_rect": [
            496.0,
            422.0,
            90.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "lbl_level",
          "maxclass": "comment",
          "text": "Level",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            600.0,
            345.0,
            100.0,
            18.0
          ]
        }
      },
      {
        "box": {
          "id": "ctl_level",
          "maxclass": "live.numbox",
          "numinlets": 1,
          "numoutlets": 2,
          "outlettype": [
            "",
            "float"
          ],
          "parameter_enable": 0,
          "patching_rect": [
            608.0,
            363.0,
            64.0,
            22.0
          ],
          "varname": "level",
          "annotation_name": "Level"
        }
      },
      {
        "box": {
          "id": "route",
          "maxclass": "newobj",
          "text": "route brightness reaction fade beatFlash floor palette bands hue whiteLeds on status level",
          "numinlets": 1,
          "numoutlets": 12,
          "outlettype": [
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            "",
            ""
          ],
          "patching_rect": [
            790.0,
            400.0,
            190.0,
            22.0
          ]
        }
      },
      {
        "box": {
          "id": "lbl_status",
          "maxclass": "comment",
          "text": "Bulbs / Rate / State",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            40.0,
            455.0,
            200.0,
            18.0
          ]
        }
      },
      {
        "box": {
          "id": "ctl_status",
          "maxclass": "comment",
          "text": "idle",
          "numinlets": 1,
          "numoutlets": 0,
          "patching_rect": [
            40.0,
            473.0,
            700.0,
            36.0
          ]
        }
      }
    ],
    "lines": [
      {
        "patchline": {
          "source": [
            "plugin",
            0
          ],
          "destination": [
            "sum",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "plugin",
            1
          ],
          "destination": [
            "sum",
            1
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "sum",
            0
          ],
          "destination": [
            "mono",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "mono",
            0
          ],
          "destination": [
            "out",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "mono",
            0
          ],
          "destination": [
            "out",
            1
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "mono",
            0
          ],
          "destination": [
            "svf_bass",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "mono",
            0
          ],
          "destination": [
            "svf_mid",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "mono",
            0
          ],
          "destination": [
            "svf_treble",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "svf_bass",
            0
          ],
          "destination": [
            "abs_bass",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "svf_mid",
            1
          ],
          "destination": [
            "abs_mid",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "svf_treble",
            2
          ],
          "destination": [
            "abs_treble",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "abs_bass",
            0
          ],
          "destination": [
            "slide_bass",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "slide_bass",
            0
          ],
          "destination": [
            "snap_bass",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "abs_mid",
            0
          ],
          "destination": [
            "slide_mid",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "slide_mid",
            0
          ],
          "destination": [
            "snap_mid",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "abs_treble",
            0
          ],
          "destination": [
            "slide_treble",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "slide_treble",
            0
          ],
          "destination": [
            "snap_treble",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "metro",
            0
          ],
          "destination": [
            "trig",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "trig",
            2
          ],
          "destination": [
            "snap_treble",
            1
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "trig",
            1
          ],
          "destination": [
            "snap_mid",
            1
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "trig",
            0
          ],
          "destination": [
            "snap_bass",
            1
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "snap_bass",
            0
          ],
          "destination": [
            "pack",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "snap_mid",
            0
          ],
          "destination": [
            "pack",
            1
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "snap_treble",
            0
          ],
          "destination": [
            "pack",
            2
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pack",
            0
          ],
          "destination": [
            "pre_levels",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pre_levels",
            0
          ],
          "destination": [
            "node",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "mono",
            0
          ],
          "destination": [
            "bonk",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "bonk",
            0
          ],
          "destination": [
            "pre_beat",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pre_beat",
            0
          ],
          "destination": [
            "node",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "loadbang",
            0
          ],
          "destination": [
            "start",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "start",
            0
          ],
          "destination": [
            "metro",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "ctl_brightness",
            0
          ],
          "destination": [
            "pre_brightness",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pre_brightness",
            0
          ],
          "destination": [
            "node",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "ctl_reaction",
            0
          ],
          "destination": [
            "pre_reaction",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pre_reaction",
            0
          ],
          "destination": [
            "node",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "ctl_fade",
            0
          ],
          "destination": [
            "pre_fade",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pre_fade",
            0
          ],
          "destination": [
            "node",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "ctl_beatFlash",
            0
          ],
          "destination": [
            "pre_beatFlash",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pre_beatFlash",
            0
          ],
          "destination": [
            "node",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "ctl_floor",
            0
          ],
          "destination": [
            "pre_floor",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pre_floor",
            0
          ],
          "destination": [
            "node",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "ctl_hue",
            0
          ],
          "destination": [
            "pre_hue",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pre_hue",
            0
          ],
          "destination": [
            "node",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "ctl_palette",
            0
          ],
          "destination": [
            "pre_palette",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pre_palette",
            0
          ],
          "destination": [
            "node",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "ctl_bands",
            0
          ],
          "destination": [
            "pre_bands",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pre_bands",
            0
          ],
          "destination": [
            "node",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "ctl_whiteLeds",
            0
          ],
          "destination": [
            "pre_whiteLeds",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pre_whiteLeds",
            0
          ],
          "destination": [
            "node",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "ctl_on",
            0
          ],
          "destination": [
            "pre_on",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pre_on",
            0
          ],
          "destination": [
            "node",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "ctl_scan",
            0
          ],
          "destination": [
            "pre_scan",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "pre_scan",
            0
          ],
          "destination": [
            "node",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "node",
            0
          ],
          "destination": [
            "route",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "route",
            0
          ],
          "destination": [
            "ctl_brightness",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "route",
            1
          ],
          "destination": [
            "ctl_reaction",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "route",
            2
          ],
          "destination": [
            "ctl_fade",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "route",
            3
          ],
          "destination": [
            "ctl_beatFlash",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "route",
            4
          ],
          "destination": [
            "ctl_floor",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "route",
            5
          ],
          "destination": [
            "ctl_palette",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "route",
            6
          ],
          "destination": [
            "ctl_bands",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "route",
            7
          ],
          "destination": [
            "ctl_hue",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "route",
            8
          ],
          "destination": [
            "ctl_whiteLeds",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "route",
            9
          ],
          "destination": [
            "ctl_on",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "route",
            10
          ],
          "destination": [
            "ctl_status",
            0
          ]
        }
      },
      {
        "patchline": {
          "source": [
            "route",
            11
          ],
          "destination": [
            "ctl_level",
            0
          ]
        }
      }
    ]
  }
}
