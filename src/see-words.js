// Things people look for that are often only in our sentence about what a cam shows, and not in its name: "palm trees", "steam train", "penguins".
// Each line is one thing, with the other words for it. The build looks for these words in the sentences and gives the search the cams (sees in all.js).
// Only things one can really see, and never the name of a place. A word with "-" in front counts in our sentences, but is not what somebody asks for.
// A line with "*" in front is an animal: whoever asks for bears gets the cams of real bears before a ski lift in Bear Valley.
module.exports = `palm trees|palm tree|palms|palm
pier|piers
jetty|jetties
boats|boat
fishing boats|fishing boat|fishing harbour|fishing harbor|fishing port
sailing boats|sailing boat|sailboats|sailboat|yachts|yacht|sailing ships|sailing ship
ships|ship|cargo ships|cargo ship|container ships|container ship|freighter|freighters|tankers|tanker
cruise ships|cruise ship|cruise liner|cruise liners
ferries|ferry|ferry boats|ferry boat
containers|container port|container terminal
cranes|crane
canal|canals
windmills|windmill
wind turbines|wind turbine
clock tower|clock towers
ferris wheel|big wheel|ferris wheels
roller coaster|roller coasters|theme park|funfair|fairground
carousel|merry go round
waterfall|waterfalls|-falls
fountain|fountains
statue|statues
monument|monuments
church|churches|church tower|church towers|steeple|spire|spires|chapel|chapels
cathedral|cathedrals
altar|altars
stained glass|stained glass windows
temple|temples
pagoda|pagodas
shrine|shrines
torii|torii gate|red gate|torii gates
mosque|mosques|minaret|minarets
castle|castles|castle ruins
ruins|ruin
palace|palaces
bridge|bridges
suspension bridge|suspension bridges
dam|dams
reservoir|reservoirs
cable car|cable cars|gondola lift
gondolas|gondola
chairlift|chairlifts|ski lift|ski lifts|ski tow
ski slope|ski slopes|ski run|ski runs
skiers|skier|snowboarders|snowboarder
ski jump|ski jumps|ski jumping
ice rink|ice rinks|ice skating|skaters
christmas tree|christmas trees
snowman|snowmen
steam train|steam trains|steam engine|steam engines|steam locomotive
freight train|freight trains|goods train|goods trains
trams|tram|streetcar|streetcars
buses|bus
trucks|truck|lorries|lorry
taxis|taxi|cabs
bicycles|bicycle|bikes|bike|cyclists|cyclist
helicopters|helicopter
rockets|rocket|launch pad|launch pads|launch tower|launch towers
telescopes|telescope|observatory|observatories
skyscrapers|skyscraper|skyline
red roofs|red roof|tiled roofs|red tiles
wooden houses|wooden house|log cabin|log cabins
cobblestones|cobbled|cobbled street|cobbled streets|cobbled square
market stalls|market stall|stalls
market|markets
cafes|cafe|cafe tables|outdoor tables
promenade|promenades|boardwalk|boardwalks|esplanade|seafront
sunbeds|sunbed|sun loungers
parasols|parasol|beach umbrellas|umbrellas
surfers|surfer|surfboards
waves|wave|big waves|breakers|-surf
swimmers|swimmer|bathers
marina|marinas
lighthouse|lighthouses
cliffs|cliff
sand dunes|sand dune|dunes|dune
island|islands
lagoon|lagoons
coral|corals|coral reef|reef
glacier|glaciers
icebergs|iceberg
canyon|canyons|gorge
desert|deserts
cactus|cactuses|cacti
red rocks|red rock|red cliffs
volcano|volcanoes
crater|craters
lava
geyser|geysers
hot spring|hot springs
smoke|smoking|ash cloud
rice fields|rice field|rice terraces|paddy fields
vineyard|vineyards|vines
orchard|orchards|fruit trees
garden|gardens|flower beds
flowers|flower
roses|rose
cherry blossom|cherry blossoms|cherry trees
plum blossom|plum trees
autumn colours|autumn colors|fall colours|fall colors|autumn leaves|autumn trees|colours of autumn
pine trees|pine tree|pines
fir trees|fir tree|firs
forest|forests|woods|woodland
waterhole|waterholes|watering hole
*elephants|elephant
*giraffes|giraffe
*zebras|zebra
*lions|lion
*hippos|hippo|hippopotamus
*rhinos|rhino|rhinoceros
*gorillas|gorilla
*chimpanzees|chimpanzee|chimps
*monkeys|monkey|macaques
*bears|bear
*bison
*buffalo|buffaloes
*wolves|wolf
*foxes|fox
*badgers|badger
*raccoons|raccoon
*squirrels|squirrel
*deer|stag|stags
*elk
*moose
*seals|seal
*sea lions|sea lion
*otters|otter|sea otters|sea otter
*dolphins|dolphin
*whales|whale|orca|orcas
*sharks|shark
*jellyfish|jelly fish
*turtles|turtle
*tortoises|tortoise
*crocodiles|crocodile
*alligators|alligator
*fish|fishes
*penguins|penguin
*puffins|puffin
*flamingos|flamingo
*swans|swan
*ducks|duck
*geese|goose
*gulls|gull|seagulls|seagull
*hens|hen|chickens|chicken|chicken coop
*hummingbirds|hummingbird
*parrots|parrot
*macaws|macaw
*storks|stork
*herons|heron
*egrets|egret
*ospreys|osprey
*owls|owl
*eagles|eagle
*falcons|falcon|peregrine|peregrines
*kestrels|kestrel
bird feeder|bird feeders|feeder|feeders
*birds|bird|seabirds
nest|nests|nest box
*cows|cow|cattle
*sheep|lambs|lamb
*goats|goat
*horses|horse|ponies|pony
*pigs|pig|piglets
*kittens|kitten
*cats|cat
*puppies|puppy
*dogs|dog
live music|guitar|guitars
golf course|golf|fairway|fairways
runway|runways
hot air balloon|hot air balloons
fire engines|fire engine|fire station
building site|construction site`.split('\n').map(l => l.split('|'));
