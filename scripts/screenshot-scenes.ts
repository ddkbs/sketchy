// Scenes for the README drawings, in the compact syntax of the `sketch` tool.

export const REQUEST = `title The life of a web request
subtitle From typing a URL to rendered data, through a typical cloud backend
dir right
group device Your device
group edge Edge
group cloud Cloud (VPC)
group services Services in cloud
group data Data in cloud
group async Async in cloud
browser Browser @globe in device
dns DNS @book-open in edge !muted
cdn CDN @simple-icons:cloudflare in edge
lb Load balancer @split in cloud
gw API gateway @shield-check in cloud !accent
auth Auth service @key-round in services
orders Orders service @simple-icons:nodedotjs in services
cache Cache @simple-icons:redis (cylinder) in data
db Database @simple-icons:postgresql (cylinder) in data
queue Queue @simple-icons:apachekafka in async
email Email worker @mail in async !muted
browser --> dns lookup
browser -> cdn HTTPS
cdn -> lb cache miss
lb -> gw
gw -> auth verify token
gw -> orders
orders -> cache read
orders -> db write
orders -> queue event
queue -> email
step Find the address: DNS turns the domain into an IP address. | browser dns browser->dns
step Nearest edge: a CDN close to you answers static files from its cache. | browser cdn browser->cdn
step Into the cloud: cache misses pass the load balancer and the API gateway. | cdn lb gw cdn->lb lb->gw
step Who is asking: the gateway checks the token with the auth service. | gw auth gw->auth
step Read and write: the orders service reads from the cache and writes to the database. | orders cache db orders->cache orders->db
step Defer slow work: emails wait in a queue, so the response does not. | orders queue email orders->queue queue->email`;

export const TRANSFORMER = `title How an LLM picks the next word
subtitle One forward pass of a decoder-only transformer
dir right
group block Transformer block × 32
prompt The cat sat on the … (note)
tok Tokenizer @scissors
emb Embeddings + positions @grid-3x3
attn Self-attention @eye in block !accent
mlp Feed-forward (MLP) @layers in block
scores Scores → probabilities @chart-column
out "mat" (62 %) (rounded) !accent
prompt -> tok
tok -> emb
emb -> attn
attn -> mlp
mlp -> scores
scores -> out sample`;

export const REPO = `title Sketchy architecture
subtitle Click a box to open the file
dir right
group src src/ (MCP server)
group partsg parts/ in src
group sceneg scene/ in src
group layoutg layout/ in src
group photosg photos/ in src
group viewer viewer/ (MCP App)
claude Claude (person)
index index.ts in src
server server.ts in src !accent
pidx Part index @database (cylinder) in partsg
builder builder.ts in sceneg
types types.ts (note) in sceneg
layout index.ts (ELK) in layoutg
callouts callouts.ts in layoutg
search search.ts @search in photosg
florence Florence-2 @scan-eye in photosg
main main.ts in viewer
render render.ts @pen-tool in viewer
steps steps.ts in viewer
annotate annotate.ts @pencil in viewer
excalidraw excalidraw.ts @download in viewer
claude -> server tool calls
index -> server
server -> builder
builder -> types
server -> layout render
server -> search
search -> florence
pidx --> layout pins
layout -> callouts
layout -> main laid-out scene
main -> render
main -> steps
main -> annotate
main -> excalidraw`;

export const DROPLET = `title The journey of one droplet
subtitle Evaporation, condensation, rain and rivers, over and over
draw cycle 200x110
slider k 0..1 = 0 hidden
shape sea 112,90 200,90 200,110 112,110 fill=blue hatch=blue
object mountain 36,80 60
object sun 182,14 20
object cloud 98,22 36
repeat i=0..3: line 54+8*i,36 50+8*i,46 color=blue
curve loop 166,94 174,64 156,36 120,24 84,24 60,32 42,44 30,56 48,74 76,88 112,98 140,99 166,94 color=gray
object drop 0,0 13 along=loop@k
text 160,74 Evaporation size=11
text 80,4 Condensation size=11
text 4,30 Rain size=11
text 84,80 River size=11`;

export const PYTHAGORAS = `title a² + b² = c²
subtitle The squares on the two short sides fill the square on the long side
draw p 130x110
shape tri 20,90 100,90 100,30 hatch=yellow
angle r 20,90 100,90 100,30
measure a 20,90 100,90 10 ~ b = 4
measure b 100,90 100,30 10 ~ a = 3
text 46,56 c = 5 size=12 !accent`;

export const CAFFEINE = `title Caffeine
molecule caf CN1C=NC2=C1C(=O)N(C(=O)N2C)C : C8H10N4O2`;

export const NIGHT_TRAIN = `title Berlin to Paris by night train
map eu -6,41,18,56 : 11 hours, one bed
Germany hatch=yellow
France hatch=blue
place berlin 52.52,13.40 Berlin
place paris 48.86,2.35 Paris
route r: berlin -> paris --dashed ~ 11 h`;

export const WATER_CYCLE = `title The water cycle
cycle c
Evaporation ~ Sun heats the sea
Condensation ~ Clouds form
Precipitation !accent ~ Rain and snow
Collection ~ Rivers run to the sea`;

export const WEB_TIMELINE = `title The web in five moments
timeline t: Key dates
1989 | Web proposed ~ At CERN
1993 | Mosaic browser
1998 | Google search
2004 | Social web
2007 | iPhone ~ The web in your pocket`;

export const ORDER_FLOW = `flowchart f : An online order
lane Customer
start s Order placed
task pay Pay
lane Shop
decision ok In stock?
task ship Ship the parcel !accent
task refund Refund
end e Done
s -> pay
pay -> ok
ok -> ship yes
ok -> refund no
ship -> e
refund -> e`;

export const SIGNUP_FLOW = `title Sign-up in two screens
screen signup phone ios : Sign up
nav Acme
header Create your account ~ It takes a minute
input E-mail
input Password
note At least 8 characters
checkbox I accept the terms on
button Continue !accent
screen done phone ios : Welcome
nav Acme
image Illustration
header You are in!
text We sent a confirmation link to your inbox.
button Start the tour !accent
tabbar *Home | Search | Profile
signup -> done tap Continue`;

export const BLUEPRINT = `theme blueprint
title How a request finds your app
browser Browser @globe
dns DNS @book-open
cdn CDN @zap !accent ~ Answers most static files
app App server @server
db Database (cylinder)
browser -> dns name
browser -> cdn request
cdn -> app cache miss
app -> db query`;

export const METAPHOR = `title CPU caches, explained as a kitchen
dir right
group real Computer
group kitchen Kitchen
reg Registers @cpu in real ~ < 1 ns
l1 L1 cache in real ~ ~1 ns
l3 L3 cache in real ~ ~10 ns
ram RAM @memory-stick in real ~ ~100 ns
ssd SSD (cylinder) in real ~ ~100 µs
hands In your hands @hand in kitchen
counter Countertop in kitchen
fridge Fridge @refrigerator in kitchen
pantry Pantry in kitchen
store Supermarket @store in kitchen !accent
reg --> hands
l1 --> counter
l3 --> fridge
ram --> pantry
ssd --> store a trip!`;

/** One small scene, drawn once per theme. */
export const themed = (theme: string) => `theme ${theme}
title How a request finds your app
browser Browser @globe
cdn CDN @zap !accent ~ Answers most static files
app App server @server
db Database (cylinder)
browser -> cdn request
cdn -> app cache miss
app -> db query`;
