/**
 * designs.ts — the ready-made designs. Each line is one card:
 *   name | artwork | layout | lettering | metal + ink | logo | back artwork
 * Artwork is `pattern:variant`, with f1–f3 to mirror it, z to zoom and w for line weight.
 * Metal is k black, g graphite, m midnight, f forest, w wine, s silver, y gold, r rose;
 * the ink letter that follows is s silver, g gold, r rose. Light metals are always inked black.
 * Logo is - for none, s for Supremo, i for initials, or the name of an emblem.
 * The back repeats the artwork, mirrored, unless told otherwise ("-" for bare metal).
 */
import { DEFAULT_CARD, NO_ART, type ArtChoice, type CardDesign, type FaceKey, type Finish, type Ink, type LayoutKey, type MarkKind, type QrStyle } from './index';
import { faceOf } from './lettering';

export const GROUPS = ['Minimal', 'Lines', 'Dots', 'Geometric', 'Nature', 'Space', 'Tech', 'Heritage', 'Framed', 'Bold', 'Wild', 'Made from your name'] as const;
export type Group = (typeof GROUPS)[number];

const TABLE: Record<Group, string> = {
  Minimal: `
Supremo||corner|sans|ks|s
Quiet||whisper|sans|ks
Blank Page||whisperCorner|sans|s
Studio||center|sans|gs
Monogram||crest|bodoni|kg
Big Name||wordmark|sans|ks
Upright||vertical|sans|s
Divide||split|sans|ks|s
Label||tag|sans|gs
Hairline|hairline:0|center|sans|ks
Edge to Edge||edge|sans|s
Four Corners||four|sans|ks|s
Nameplate||plate|sans|s
Side Note||panel|sans|ks
Swiss||tower|sans|s
Headline||footer|sans|ks
Air||ruled|italiana|ks
Editor||tower|bodoni|s
Milan||stacked|italiana|kg
Senate||ruled|cinzel|gs
Dot Matrix||corner|dot|ks
Dot Headline||footer|dot|s
Typist||whisperCorner|mono|ks
Centre Line|rules:1|edge|sans|ks
Skyline Zero|rules:2|corner|sans|s
Crosshair|rules:4|whisperCorner|mono|ks
Photo Corners|corners:0|center|sans|ks
Opposites|corners:1|center|bodoni|kg
One Line|slash:3|corner|sans|ks
Full Stop|dots:2|corner|sans|s
Thin Moon|eclipse:0|corner|italiana|mg
Halo Ring|eclipse:3|whisper|sans|ks
Signed||signature|sign|ks
Copperplate||signature|script|kg
Love Letter||signature|allura|r
By Hand||signature|pen|s
Definition||define|cormorant|ks
Statement||statement|bodoni|ks
Logo Only||bareMark|sans|ks|s
Soft Spoken||lower|round|r
Capital||giant|bodoni|ks
Big Initial||giant|sans|s
Title Wall||four|syne|y
Low Key||lower|sans|gs
Bare Gold||corner|marcellus|y
Midnight Post||top|cormorant|mg
Forest Floor||cornerRight|marcellus|fg
Claret||center|bodoni|wg`,
  Lines: `
Swell|waves:0|tag|sans|ks
Ribbon|waves:1|corner|sans|ms
Twist|waves:2|corner|syne|ks
Lowlands|waves:3|top|cormorant|fs
Horizon Eye|waves:4|whisper|sans|s
Pulsar|ridges:0|corner|mono|ks
Signal|ridges:3|plate|tech|gs
Topo|contours:0|tag|sans|fs
Elevation|contours:1|plate|mono|ks
Basin|contours:2|corner|sans|ms
Estuary|contours:3|center|round|ks
Survey|contours:4|panel|mono|s
Drift|flow:0|corner|cormorant|ms
Kelp|flow:1|tag|sans|fg
Rapids|flow:2|plate|syne|ks
Undertow|flow:3|center|italiana|ms
Slipstream|current:0|corner|sans|s
Island|current:1|whisper|marcellus|ms
Obstacle|current:2|corner|syne|ks
Magnet|field:0|whisperCorner|mono|ks
Polarity|field:2|lower|sans|y
Dawn|rays:0|corner|sans|y
First Light|rays:1|top|marcellus|ks
Beam|rays:2|corner|wide|gs
Daybreak|rays:3|cornerRight|italiana|r
Halo|rays:4|corner|sans|ks
Interference|moire:0|corner|sans|ks
Two Drops|moire:1|corner|bodoni|ms
Overtone|moire:2|corner|sans|s
Venn|moire:3|whisper|sans|ks
Quarter Turn|rings:0|corner|sans|gs
Echo Chamber|rings:1|corner|wide|ks
Sonar|rings:2|tag|mono|fs
Nested|rings:3|corner|sans|r
Slinky|rings:4|corner|round|ks
Unwind|spiral:2|corner|cormorant|ks
Groove|spiral:1|top|syne|s
Hypnosis|spiral:0|corner|deco|wr
Banknote|guilloche:0|corner|cinzel|fg
Treasury|guilloche:1|top|marcellus|ks
Rosette|guilloche:2|corner|cormorant|kg
Bond|guilloche:3|corner|bodoni|s
Watermark|guilloche:4|ruled|cinzel|fg
Pendulum|harmonograph:1|corner|sans|ks
Knot|harmonograph:3|corner|italiana|mr
Propeller|harmonograph:2|corner|syne|s
Spirograph|spiro:0|corner|round|ks
Sunwheel|spiro:1|corner|cinzel|kg
Gear Lace|spiro:4|corner|mono|gs
Marguerite|spiro:3|corner|cormorant|r
String Art|strings:0|corner|sans|ks
Web Corner|strings:3|corner|sans|s
North Star|strings:2|corner|marcellus|mg
Hammock|strings:1|center|italiana|ks
Silk|silk:0|top|italiana|wr
Satin|silk:1|corner|bodoni|ks
Chiffon|silk:2|top|cormorant|r
Organza|silk:3|whisper|italiana|kg
Taffeta|silk:4|top|bodoni|ms
Pleats|veil:0|top|sans|s
Hyperbola|veil:1|corner|tech|ks
Corona|veil:2|corner|marcellus|kg
Slipper|veil:3|corner|syne|gs
Infinity Room|tunnel:0|whisperCorner|sans|ks
Twister|tunnel:1|corner|sans|s
Delta|tunnel:2|corner|wide|ks
Hex Drop|tunnel:3|corner|tech|ms
Vault|tunnel:4|whisperCorner|mono|gs
Resonance|chladni:2|center|sans|ks
Tuning Fork|chladni:0|whisper|sans|s
Bell|chladni:3|tag|marcellus|kg
Cymatic|chladni:4|center|cormorant|ms
Net|ripple:1|center|mono|ks
Double Slit|ripple:0|corner|sans|gs
Oscilloscope|lissajous:1|corner|tech|fs
Basket|lissajous:3|corner|sans|y
Hourglass|lissajous:0|corner|deco|ks
Slash|slash:0|top|sans|ks
Downpour|slash:2|corner|mono|ms
Venetian|horizon:2|corner|sans|s
Fade|horizon:1|corner|sans|ks
Low Tide|horizon:0|tag|marcellus|ms
Quasicrystal|quasar:3|tag|mono|ks
Petri Dish|quasar:0|plate|sans|s`,
  Dots: `
Halftone|halftone:0|corner|sans|ks
Sunspot|halftone:1|corner|syne|s
Soft Focus|halftone:2|corner|round|r
Diagonal Press|halftone:3|corner|sans|gs
Print Shop|halftone:4|corner|anton|s
Lava|halftone:5|plate|syne|wr
Night Side|sphere:0|corner|sans|ks
Far Planet|sphere:1|corner|wide|ms
Scanline Ball|sphere:2|corner|tech|ks
Donut|sphere:3|corner|round|r
Sunflower|sunflower:0|corner|cormorant|y
Seed Head|sunflower:1|corner|marcellus|fg
Bloom Point|sunflower:2|corner|sans|ks
Dandelion|sunflower:3|corner|italiana|s
Night Sea|tide:0|top|sans|ms
Data Tide|tide:1|top|dot|ks
Dune Sea|tide:2|top|cormorant|y
Particle Bay|tide:3|top|mono|gs
Spiral Arm|galaxy:0|corner|sans|ks
Pinwheel|galaxy:1|corner|italiana|mg
Andromeda|galaxy:2|whisperCorner|sans|ms
Outer Arm|galaxy:3|corner|wide|ks
Chaos Theory|strange:0|corner|mono|ks
Attractor|strange:1|corner|sans|s
Ghost|strange:2|corner|cormorant|gs
Smoke Ring|strange:3|corner|italiana|ks
Stardust|dust:0|corner|sans|ks
Sediment|dust:1|top|marcellus|y
Black Hole|dust:2|corner|tech|ks
Sandstorm|dust:3|corner|syne|r
Pegboard|grid:0|corner|sans|gs
Fine Grid|grid:1|center|mono|ks
Bullet Journal|grid:2|tag|sans|s
Go Board|grid:3|center|dot|ks`,
  Geometric: `
Loops|truchet:0|tag|sans|ks
Noodles|truchet:1|plate|round|s
Garden Path|truchet:2|center|sans|fg
Racetrack|truchet:3|tag|syne|ks
Ripple Tile|truchet:4|plate|sans|ms
Ten Print|tenprint:0|center|mono|ks
Commodore|tenprint:1|plate|pixel|gs
Bold Maze|tenprint:2|plate|anton|s
Breaking Up|tenprint:3|corner|sans|ks
Honeycomb|hex:0|corner|sans|y
Hive|hex:1|corner|tech|ks
Big Cells|hex:2|corner|wide|gs
Full Hive|hex:3|tag|sans|kg
Honey Drops|hex:4|corner|syne|y
Building Blocks|cubes:0|corner|sans|ks
Tumbling|cubes:1|corner|mono|s
Penrose|cubes:2|corner|marcellus|ms
Impossible|cubes:3|plate|sans|gs
Shatter|prism:0|corner|wide|ks
Splinter|prism:1|corner|tech|s
Pyramid|prism:2|corner|anton|kg
Tessera|prism:3|plate|sans|ks
Flock|prism:4|corner|syne|ms
Bauhaus|bauhaus:0|corner|sans|ks
Toy Box|bauhaus:1|plate|round|s
School of 1919|bauhaus:2|corner|deco|y
Alphabet|bauhaus:3|corner|syne|gs
Corner Shop|bauhaus:4|corner|sans|r
Floor Plan|blocks:0|corner|sans|ks
De Stijl|blocks:2|corner|sans|s
Partition|blocks:3|tag|mono|ks
Confetti|confetti:0|center|round|ks
Party Mix|confetti:1|plate|syne|wr
Big Memphis|confetti:2|corner|round|r
Pins|confetti:3|center|sans|s
Terrazzo|terrazzo:0|tag|sans|gs
Speckle|terrazzo:1|center|cormorant|s
Marble Chip|terrazzo:2|plate|marcellus|y
Cracked Ice|cells:0|center|sans|ms
Giraffe|cells:1|plate|round|y
Big Pebbles|cells:2|tag|syne|ks
River Stones|cells:3|corner|marcellus|s
Nuclei|cells:4|center|mono|fs
Cut Stone|facets:0|center|cinzel|ks
Diamond Dust|facets:1|plate|wide|gs
Origami|facets:2|tag|sans|s
Gem|facets:3|center|cinzel|kg
Tweed|chevron:0|tag|marcellus|gs
Herringbone|chevron:1|plate|bodoni|ks
Sergeant|chevron:2|plate|stencil|fs
Arrowhead|chevron:3|corner|wide|ks
Zigzag|chevron:4|plate|anton|s
Cane|weave:0|center|marcellus|y
Basketweave|weave:2|tag|cormorant|ks
Parquet|weave:3|plate|sans|r
Bubble|lens:0|corner|tech|ks
Checkered Ball|lens:1|plate|sans|s
Pinched|lens:3|whisperCorner|mono|ks
Venetian Ball|lens:4|corner|sans|ms
Pixel Drift|pixels:0|corner|pixel|ks
Pixel Rain|pixels:1|top|pixel|fs
Big Bits|pixels:2|corner|tech|s
Map Tiles|pixels:3|plate|pixel|ms
Last Byte|pixels:4|corner|mono|ks
Plus Plus|plus:0|corner|sans|ks
Graph Paper|plus:1|center|mono|s
Cross Stitch|plus:2|tag|sans|r
Turning Point|plus:3|corner|sans|gs
Hilbert|hilbert:0|corner|mono|ks
Fine Hilbert|hilbert:1|corner|tech|s
Key|hilbert:2|corner|wide|kg
Dragon Curve|dragon:0|corner|cormorant|wg
Paper Dragon|dragon:1|corner|sans|ks
Sierpinski|triforce:0|corner|sans|ks
Pennants|triforce:2|corner|syne|s`,
  Nature: `
Ink Peaks|peaks:0|top|cormorant|s
Ridge Line|peaks:1|top|sans|ks
High Range|peaks:2|top|marcellus|ms
Foothills|peaks:3|top|italiana|y
Summit|peaks:4|corner|sans|gs
Dunes|dunes:0|tag|sans|y
Long Beach|dunes:1|top|cormorant|r
Sahara|dunes:2|plate|marcellus|y
Tideline|dunes:3|center|sans|ms
Woodgrain|wood:0|tag|marcellus|gs
Walnut|wood:1|plate|cormorant|wg
Oak|wood:2|center|cinzel|y
Sprig|sprig:0|corner|cormorant|fs
Olive Branch|sprig:1|corner|marcellus|fg
Wild Garden|sprig:2|top|script|r
Two Leaves|sprig:3|corner|cormorant|s
Laurel|sprig:4|center|cinzel|kg
Fern|fern:0|corner|sans|fs
Frond|fern:1|corner|italiana|s
Undergrowth|fern:2|corner|cormorant|fg
Bare Tree|tree:0|corner|cormorant|ks
Family Tree|tree:1|corner|marcellus|y
Winter Oak|tree:2|corner|italiana|ms
Lungs|tree:3|corner|sans|wr
Light Rain|rain:1|corner|sans|ms
Monsoon|rain:0|center|mono|ks
Drizzle|rain:2|whisperCorner|cormorant|s
Bloom|petals:0|corner|italiana|r
Corner Petal|petals:1|corner|sans|ks
Hibiscus|petals:2|corner|syne|wr
Daisy|petals:3|whisperCorner|cormorant|s
Nautilus|shell:0|corner|bodoni|ks
Golden Shell|shell:1|corner|marcellus|kg
Fossil|shell:2|corner|cormorant|y
Lotus Pond|lotus:0|corner|cormorant|ms
Lotus Rising|lotus:2|corner|italiana|r
Little Lotus|lotus:3|corner|sans|ks
Snowflake|snow:0|corner|sans|ms
Deep Winter|snow:1|corner|italiana|s
First Snow|snow:2|corner|cormorant|ks
Coral|labyrinth:0|plate|round|r
Big Coral|labyrinth:1|panel|syne|ks
Moss|labyrinth:2|tag|sans|fg
Brain Coral|labyrinth:3|corner|sans|s`,
  Space: `
Night Sky|stars:0|corner|sans|ks
Clear Night|stars:1|whisper|italiana|ms
Milky Way|stars:2|center|sans|ks
Lone Star|stars:3|corner|marcellus|mg
Moon Phases|moons:0|corner|italiana|ks
Lunar Month|moons:1|corner|sans|ms
Half Moons|moons:2|lower|cormorant|kg
Moonrise|moons:3|whisper|italiana|s
Orbit|orbits:0|corner|sans|ks
Solar System|orbits:1|corner|wide|ks
Tilted Orbits|orbits:2|whisperCorner|tech|ms
Three Bodies|orbits:3|corner|mono|s
Outer Planets|orbits:4|corner|sans|gs
Crescent|eclipse:0 f1|cornerRight|italiana|fg
Eclipse|eclipse:1|corner|sans|ks
Big Moon|eclipse:2|corner|bodoni|ks
Transit|eclipse:4|whisperCorner|sans|s
Retro Sun|sunset:0|corner|sans|wg
Sun on Water|sunset:1|corner|italiana|y
Endless Summer|sunset:4|corner|narrow|r
Globe|globe:0|corner|sans|ks
Close Orbit|globe:1|corner|wide|ms
Pole Star|globe:2|corner|mono|gs
Rising Earth|globe:3|top|sans|ks
World Stage|globe:4|corner|marcellus|kg
Saturn|planet:0|corner|sans|ks
Ringed|planet:2|corner|cormorant|mg
Gas Giant|planet:3|corner|tech|s
Comet|comet:0|corner|sans|ms
Falling Star|comet:1|corner|italiana|kg
Warp|comet:2|corner|tech|ks
Vinyl Sun|synth:1|top|wide|wr`,
  Tech: `
Mainboard|circuit:0|corner|mono|ks
Motherboard|circuit:1|tag|tech|fg
Big Traces|circuit:2|plate|tech|ks
Solder|circuit:3|corner|mono|s
Silicon|circuit:4|center|tech|ms
Grid Runner|synth:0|top|wide|ks
Outrun|synth:3|top|tech|mr
Flat Land|synth:2|top|mono|s
Wireframe|terrain:0|top|sans|ks
Low Poly|terrain:1|top|tech|gs
Mission Peak|terrain:2|top|mono|fs
Valley|terrain:3|top|wide|ks
Torus|torus:0|corner|sans|ks
Halo Drive|torus:1|corner|tech|ms
Knotted|torus:2|corner|wide|s
Iris|torus:3|corner|mono|ks
City Lights|skyline:0 f1|top|sans|ks
Downtown|skyline:3|top|narrow|gs
Skyscraper|skyline:4|top|wide|ms
City Block|streets:0|tag|sans|ks
Old Town|streets:1|plate|marcellus|s
Riverside|streets:2|center|sans|ms
Street View|streets:3|corner|mono|ks
Metro|metro:0|tag|sans|s
Night Bus|metro:1|corner|narrow|ks
Interchange|metro:2|plate|sans|ks
Express|metro:3|top|wide|r
Double Helix|helix:0|corner|mono|ks
Genome|helix:1|corner|sans|ms
Sequence|helix:3|corner|tech|s
Data Mosh|glitch:0|corner|tech|ks
Static|glitch:1|plate|mono|s
Buffering|glitch:2|corner|pixel|ks
Tearing|glitch:3|corner|wide|wr
Blueprint|blueprint:0|corner|mono|ms
Part No. 1|blueprint:1|corner|stencil|s
Workshop|blueprint:2|corner|mono|gs
Terminal||terminal|mono|ks
Hacker|binary:0|terminal|mono|fs
Boarding Pass|ticket:0|ticket|mono|s
Passport||passport|sans|wg
Viewfinder|hud:0|center|mono|ks
Record|hud:1|center|dot|ks
Rule of Thirds|hud:2|whisper|sans|s
Ruler|ruler:0|corner|mono|y
Tape Measure|ruler:2|corner|stencil|ks
Labyrinth|labyrinths:0|center|sans|ks
Micro Maze|labyrinths:1|plate|tech|s
Maze Runner|labyrinths:2|plate|anton|ks`,
  Heritage: `
Jaali|jaali:0|center|marcellus|ks
Fine Jaali|jaali:1|plate|cinzel|fg
Agra|jaali:2|tag|cormorant|s
Half Screen|jaali:3|corner|marcellus|wg
Lattice Window|jaali:4|center|cinzel|y
Star Lattice|khatam:0|center|cinzel|mg
Isfahan|khatam:1|plate|marcellus|ms
Courtyard|khatam:2|tag|cormorant|fg
Seigaiha|seigaiha:0|tag|sans|ms
Small Waves|seigaiha:1|plate|marcellus|ks
Kyoto|seigaiha:2|center|cormorant|wg
Island of Waves|seigaiha:3|top|italiana|s
Asanoha|asanoha:0|center|sans|ks
Hemp Leaf|asanoha:1|plate|cormorant|fs
Big Asanoha|asanoha:2|tag|marcellus|r
Deco Fans|fans:0|center|deco|kg
Ginkgo|fans:1|plate|cormorant|y
Grand Lobby|fans:2|plate|lime|ks
Scallops|fans:3|center|deco|wg
Mandala|mandala:0|corner|marcellus|kg
Half Mandala|mandala:1|corner|cormorant|wr
Quarter Mandala|mandala:3|corner|cinzel|fg
Rose Window|mandala:4|corner|cinzel|ms
Peacock|peacock:0|corner|cormorant|mg
Mayura|peacock:2|center|marcellus|fg
Plume|peacock:3|corner|italiana|s
Kolam|kolam:0|corner|marcellus|r
Rangoli|kolam:1|corner|cormorant|wg
Morning Kolam|kolam:2|center|cinzel|s
Doorstep|kolam:3|corner|sans|ks
Temple Floor|kolam:4|plate|cinzel|y
Flower of Life|flower:0|corner|marcellus|kg
Sacred Grid|flower:1|center|cinzel|ks
Sixfold|flower:2|tag|sans|gs
Seed of Life|flower:3|corner|cormorant|s
Meander|greek:0|ruled|cinzel|kg
Olympia|greek:1|ruled|cinzel|s
Marathon|greek:2|top|marcellus|ms
Old Press||stacked|gothic|kg
Broadsheet||footer|gothic|s`,
  Framed: `
Fine Frame|hairline:1|ruled|cinzel|kg
Triple Line|hairline:2|center|cormorant|s
Heavy Frame|hairline:3|stacked|sans|ks
Capsule|hairline:4|center|italiana|r
Picture Frame|hairline:5|center|marcellus|kg
Corner Lines|corners:2|center|deco|gs
Rounded Corners|corners:3|center|sans|s
Crop Marks|corners:4|whisper|mono|ks
Tear Off|ticket:1|corner|mono|s
Matinee|ticket:2|center|lime|wg
Admit One|ticket:3|center|stencil|y
Gatsby|deco:0|ruled|deco|kg
Grand Hotel|deco:1|stacked|lime|wg
Speakeasy|deco:2|crest|deco|kg
Stepped|deco:3|center|cinzel|s
Film Strip|film:0|center|narrow|ks
Super 8|film:1|center|mono|gs
Negative|film:2|stacked|deco|s
Rope|rope:0|center|cormorant|ms
Sailor|rope:1|ruled|marcellus|ms
Plaque|notch:0|ruled|cinzel|y
Cigar Band|notch:2|stacked|lime|wg
Octagon|notch:1|center|sans|gs
Studs|notch:3|ruled|marcellus|kg
Tramlines|rules:0|ruled|bodoni|ks
Ledger|rules:3|top|mono|s
Seal||seal|marcellus|kg
Coin|corners:3|seal|cinzel|y
Arch||arc|deco|kg
Marquee|deco:3|arc|lime|wr`,
  Bold: `
Billboard||billboard|anton|ks
Shout||billboard|sans|s
Wire Shout||outline|anton|ks
Chorus||echo|anton|s
Loud Echo||echo|wide|ks
Neon Sign||wordmark|neon|kr
Newsstand||footer|narrow|ks
Tall Order||tower|narrow|s
Poster Paint||billboard|syne|wr
Stencilled||billboard|stencil|fs
Gothic Night||wordmark|gothic|ks
Bubble Gum||billboard|round|r
Arcade||wordmark|pixel|ks
Op Art|zebra:0|plate|anton|s
Hourglass Op|zebra:1|plate|sans|ks
Black Pearl|zebra:2|corner|sans|ks
Mattress|zebra:3|plate|round|s
Shifted|zebra:4|tag|wide|ks
Sunray|burst:0|corner|anton|y
Big Top|burst:1|seal|lime|wg
Sunburst|burst:2|plate|narrow|kg
Spotlight|burst:3|plate|syne|ks
Corner Burst|burst:4|cornerRight|anton|s
Rainbow|arches:0|top|round|ks
Little Rainbow|arches:1|top|round|r
Radio Wave|arches:2|top|sans|ms
Amphitheatre|arches:3|plate|syne|ks
Target|arches:4|corner|anton|s
Half and Half|split:0|whisperCorner|sans|ks
Raked Edge|split:1|top|wide|ks
Tide Mark|split:2|top|sans|s
Cut Corner|split:3|top|anton|ks
Big Wave|split:4|top|round|ms
Spine|split:5|corner|bodoni|wg
Racing Stripe|stripes:0|corner|wide|ks
Le Mans|stripes:1|top|narrow|gs
Tracksuit|stripes:2|corner|wide|ms
Sunblind|stripes:3|whisperCorner|sans|y
Hazard|stripes:4|whisperCorner|stencil|y
Belt|stripes:5|corner|sans|ks
Growing Dots|dots:0|plate|round|s
Connect Four|dots:1|plate|syne|ks
Polka|dots:3|center|round|r
Domino|dots:4|top|sans|ks
Finish Line|checker:0|corner|anton|ks
Taxi|checker:1|top|wide|y
Chess Club|checker:2|plate|bodoni|ks
Dissolve|checker:3|corner|tech|s
Pit Lane|checker:4|top|narrow|ks`,
  Wild: `
Lightning|bolt:0|corner|anton|ks
Thunderstorm|bolt:1|center|gothic|ms
Struck|bolt:2|corner|sans|s
Tiger|tiger:0|center|syne|y
Tigress|tiger:1|center|italiana|r
White Tiger|tiger:2|whisper|sans|s
Splash|splash:0|corner|syne|ks
Ink Blot|splash:1|corner|bodoni|s
Paint Bomb|splash:2|whisperCorner|round|wr
Spatter|splash:3|corner|anton|ks
Fishbowl|lens:2|corner|anton|s
Melt|labyrinth:1|plate|syne|ks
Trip|zebra:1|seal|syne|s
Double Vision|moire:3 w1.8|plate|round|mr
Bad Reception|glitch:1 w1.6|wordmark|tech|ks
Kaleidoscope|chladni:3 w1.5|bareMark|syne|ks|s
Third Eye|waves:4 w1.6|bareMark|sans|wg|eye
Vertigo|rings:2 w1.6|seal|lime|ks
Fever Dream|flow:2|center|gothic|wr
Night Market|bauhaus:3|panel|syne|mr
Dragon Scale|cells:1|panel|gothic|fg
Disco|lens:1|panel|round|ks
Haunted|tree:3|corner|gothic|ks
Fossil Fuel|barcode:2|plate|stencil|y
Supernova|burst:1|bareMark|sans|ks|star
Sun King|burst:3|corner|lime|y
Big Cat|tiger:0|bareMark|sans|ks|cat
Voltage|bolt:1|bareMark|sans|y|zap
Rave|strange:3 w1.6|wordmark|neon|kr
Shatterproof|facets:2 w1.8|plate|anton|ks
Jungle|fern:2|panel|round|fg
Warehouse|weave:1|plate|stencil|ks
Piano Bar|piano:0|top|lime|ks
Jazz Hands|piano:1|corner|deco|s
Encore|piano:2|top|script|kg
Long Play|vinyl:0|corner|syne|ks
B-Side|vinyl:1|corner|narrow|s
Needle Drop|vinyl:2|top|sans|wg
Shutter|aperture:0|corner|sans|ks
Stop Down|aperture:2|corner|mono|s
Melody|stave:0|corner|script|ks
Symphony|stave:1|top|bodoni|kg
Dial Up|dial:4|corner|tech|ks
Compass Rose|dial:2|corner|marcellus|mg
Ten Past Ten|dial:0|corner|bodoni|ks
Speedometer|dial:1|corner|wide|wr
Flight Path|route:0|top|sans|ms
Layover|route:1|whisperCorner|mono|s
Open Road|swell:1|top|wide|ks`,
  'Made from your name': `
Your Print|print:0|corner|sans|ks
Close Print|print:2|corner|sans|s
Thumb|print:3|whisperCorner|mono|ks
Evidence|print:1|corner|stencil|y
Your Voice|voice:0|whisperCorner|sans|ks
Loud Voice|voice:1|plate|anton|s
Equaliser|voice:2|top|tech|ms
Voice Note|voice:3|corner|round|r
Your Halo|voice:4|corner|sans|ks
Morse|morse:0|lower|mono|ks
Telegram|morse:1|plate|mono|y
Dot Dash|morse:2|top|dot|ks
SOS|morse:3|corner|stencil|s
Braille|braille:0|lower|sans|s
Touch|braille:1|plate|sans|ks
Feel It|braille:2|plate|round|gs
Binary You|binary:0|corner|mono|fs
Machine Name|binary:1|plate|tech|ks
Punch Card|binary:3|corner|mono|y
Your Stars|constellation:0|corner|italiana|ms
Born Under|constellation:1|whisperCorner|cormorant|kg
Star Chart|constellation:3|corner|marcellus|mg
Barcode|barcode:0|corner|mono|s
Price Tag|barcode:1|top|sans|ks
Spine Code|barcode:3|corner|mono|ks
Your Aura|aura:0|corner|italiana|mr
Wild Aura|aura:1|corner|syne|ks
Big Aura|aura:2|corner|cormorant|wr
Calm Aura|aura:3|whisperCorner|sans|s
Tree Rings|aura:4|corner|marcellus|y
Pixel You|dna:0|corner|pixel|ks
Totem|dna:1|corner|dot|s`,
};

const METAL: Record<string, Finish> = { k: 'black', g: 'graphite', m: 'midnight', f: 'forest', w: 'wine', s: 'silver', y: 'gold', r: 'rose' };
const INK: Record<string, Ink> = { s: 'silver', g: 'gold', r: 'rose' };

export interface Design {
  id: string;
  name: string;
  group: Group;
  finish: Finish;
  ink: Ink;
  layout: LayoutKey;
  face: FaceKey;
  art: ArtChoice;
  back: ArtChoice;
  style: QrStyle;
  mark: { kind: MarkKind; symbol?: string };
}

function readArt(s = ''): ArtChoice {
  if (!s || s === '-') return NO_ART;
  const [head, ...more] = s.split(' ');
  const [id, v] = head.split(':');
  const get = (k: string, or: number) => Number(more.find((m) => m[0] === k)?.slice(1) ?? or);
  return { id, v: Number(v), flip: get('f', 0), zoom: get('z', 1), weight: get('w', 1) };
}

const STYLE: Partial<Record<FaceKey, QrStyle>> = { dot: 'dots', round: 'soft', deco: 'soft', script: 'soft', allura: 'soft', italiana: 'soft', syne: 'soft', tech: 'bars', narrow: 'bars', neon: 'dots' };

export const DESIGNS: Design[] = GROUPS.flatMap((group) =>
  TABLE[group]
    .trim()
    .split('\n')
    .map((row): Design => {
      const [name, art, layout, face, metal, mark = '-', back] = row.split('|');
      const a = readArt(art);
      const finish = METAL[metal[0]];
      return {
        id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        name,
        group,
        finish,
        ink: INK[metal[1]] || 'black',
        layout: layout as LayoutKey,
        face: face as FaceKey,
        art: a,
        back: back ? readArt(back) : { ...a, flip: a.flip ^ 1 },
        style: STYLE[face as FaceKey] || 'square',
        mark: mark === '-' ? { kind: 'none' } : mark === 's' ? { kind: 'supremo' } : mark === 'i' ? { kind: 'initials' } : { kind: 'symbol', symbol: mark },
      };
    }),
);
const BY_ID = new Map(DESIGNS.map((d) => [d.id, d]));
export const findDesign = (id: string) => BY_ID.get(id);

/** Put on a design, keeping everything the customer typed, their own logo, and how they set up the code. */
export function wear(card: CardDesign, d: Design): CardDesign {
  const own = card.mark.kind === 'logo' && card.mark.path;
  return {
    ...card,
    design: d.id,
    finish: d.finish,
    ink: d.ink,
    layout: d.layout,
    face: d.face,
    size: 1,
    art: d.art,
    mark: own ? card.mark : { ...card.mark, kind: d.mark.kind, symbol: d.mark.symbol || card.mark.symbol, size: 1 },
    back: { ...card.back, art: d.back, style: d.style },
  };
}
export const sampleOf = (d: Design, name = 'Aarav Mehta', line = 'Founder, Studio Nine') => wear({ ...DEFAULT_CARD, name, line }, d);

/** Lettering a design needs before it can be drawn. */
export const designFaces = (d: Design): FaceKey[] => [d.face, faceOf(d.face).pair, 'sans'];
