"""Where the site looks closely. Every centre gets full-detail tiles for 1.75 km around it.

SCENES are the origins of the event scenes (they must equal SC.<key>.at in scenes.js: scene
code is written in metres from these points). HOT are the areas several events share.
LIDAR lists the scene origins whose roofs get measured forms from the 2017 topobathy LiDAR
(the tiles cached by tools/scan/lidar.py), within 155 m as before.
"""
SCENES = {
    'battle': (40.75272, -73.97723, 700), 'rebirth': (40.67650, -74.01300, 520),
    'expo': (40.74610, -73.84485, 750), 'harlem': (40.81002, -73.95005, 560),
    'times': (40.75800, -73.98550, 520), 'sanctum': (40.72906, -74.00057, 480),
    'ferry': (40.68400, -74.02600, 1200), 'coney': (40.57450, -73.98100, 700),
    'village': (40.73082, -73.99754, 560), 'grc': (40.71150, -74.01550, 560),
    'reveal': (40.75050, -73.99050, 560), 'liberty': (40.68925, -74.04450, 900),
    'rockefeller': (40.75874, -73.97870, 480), 'gargantos': (40.75250, -73.98100, 480),
    'kitchen': (40.76200, -73.99250, 480), 'centralpark': (40.77404, -73.97086, 650),
    'queens': (40.71800, -73.84400, 450), 'bridge': (40.84660, -73.92860, 700),
    'rebirth43': (40.68043401703836, -74.01745364227806, 880),
}
HOT = {
    'midtown-east': (40.7527, -73.9772, 600),    # Grand Central, Park Ave, 42nd St
    'times-square': (40.7580, -73.9855, 450),
    'village': (40.7300, -73.9990, 500),         # Bleecker St, Washington Square
    'hells-kitchen': (40.7620, -73.9925, 450),
    'lower-manhattan': (40.7120, -74.0140, 550),  # One WTC, Battery Park City
    'forest-hills': (40.7180, -73.8440, 450),
    'harbour': (40.6870, -74.0350, 1200),        # Liberty Island, the ferry lanes
    'flushing-meadows': (40.7461, -73.8449, 750),
}
LIDAR = ['battle', 'bridge', 'centralpark', 'coney', 'expo', 'gargantos', 'grc', 'harlem', 'kitchen',
         'liberty', 'queens', 'reveal', 'rockefeller', 'sanctum', 'times', 'village']
