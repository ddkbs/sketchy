import type { Pack } from "../../core/index.js";
import { llmBlock } from "./llm.js";
// Loading the pack puts its things on every stage.
import "./things.js";

/** How AI models run: the hardware, and how a language model picks its next token. */
export const inference: Pack = {
  manifest: {
    name: "inference",
    title: "Inference",
    version: "1.0.0",
    minCore: "0.3.0",
    summary:
      "how AI models run: GPUs, racks and servers on a stage, and a walk through one step of a language model (tokens, embeddings, layers, attention, next-token odds, KV cache)",
    blocks: [
      {
        name: "llm",
        syntax: "llm <id> [: title]",
        summary:
          "One generation step of a transformer: prompt <tokens>, next <word p, word p>, layers <n>, kv; steps walk tokens, embeddings, layers and attention, odds, the chosen token.",
      },
    ],
    docs: `Hardware on a stage: gpu (load=0..1 spins its fans and fills the load bar), gpu-node (4U server with an open bay: gpus go "in" it), node (u=1..3, state=on|off|error), network-switch, rack (nodes stand in it, stack the next ones with "on"), cable (color=blue, flow=yes runs data along it), cpu, chip (load lights its cores), ram, ssd, power-supply (load spins its fan), fan (load=0 stops it), cooling (flow=no stops the coolant).
Change a thing in a step: "@2 g1 load=0.9". Highlight one with k[g1].
Language model walk: "llm m : title", then
  prompt The cat sat on the     (spaces split tokens; un|believ|able splits a word into pieces)
  next mat 0.62, floor 0.21, sofa 0.09     (the first is chosen; end a word with ! to choose another)
  layers 4     (boxes to draw, default 3)
  kv     (show the KV cache)
Step N shows stage N: 1 tokens, 2 embeddings, 3 layers with attention, 4 next-token odds, 5 the chosen token joins the prompt (and the KV cache grows). Parts to highlight: tokens, t1..tN, embed, layers, attention, probs, next, kv.`,
    examples: [
      {
        title: "How a model picks the next word",
        scene: `llm m : How a model picks the next word
prompt The cat sat on the
next mat 0.62, floor 0.21, sofa 0.09
layers 3
kv

step Tokens: The prompt is cut into tokens, small pieces of text. | m[tokens]
step Embeddings: Each token becomes a vector of numbers that carries its meaning. | m[embed]
step Layers: Attention lets the last token look back at the ones before it. | m[layers] m[attention]
step Odds: The model scores every word it knows; these are the likeliest. | m[probs]
step Pick: The winner is added to the text, and the cache keeps the work for next time. | m[next] m[kv]`,
      },
      {
        title: "A GPU server",
        scene: `stage g : A GPU server
rack r
gpu-node n1 in r ~ GPU node
gpu a in n1
gpu b in n1
node n2 on n1 ~ Storage node
node n3 on n2 ~ Web node
network-switch s on n3 ~ Switch
cable c right of r color=blue size=2 ~ Network cable
@2 a load=0.9
@2 b load=0.6
@3 c flow=yes

step Idle: A rack holds servers; one has two GPUs that are not doing anything yet. | g[n1]
step Busy: A request arrives and the GPU fans spin up as the load rises. | g[a]:pulse g[b]
step Data flows: The switch connects the node to the network, so answers can leave. | g[c] g[s]`,
      },
    ],
  },
  figures: [llmBlock],
};
