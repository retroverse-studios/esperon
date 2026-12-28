"""Four cards in three looks, to choose the look of the painted pack from.

    python3 tools/trial.py        paints into art/raw/, which git ignores. `limn` sends the words to an image model.
"""
import os, subprocess

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "art", "raw", "")
os.makedirs(OUT, exist_ok=True)

END = " Only what is described and nothing added, one large simple subject in the middle that reads at a small size, tall upright picture. No text, no letters, no numbers, no signature, no border."
# Each card, and its colours in the old print and the carving. Without them the model put every colour on everything.
SCENES = {
    "ship": ("One tall three-masted sailing ship in full sail, seen from the side, on a few curling waves, a small red flag at the top", "cream sails, a brown hull, blue-green waves"),
    "fox": ("One clever red fox sitting upright, facing us with its head tilted and a sly smile, bushy tail curled round its feet", "russet orange fur, white chest and tail tip, black feet"),
    "letter": ("One single closed cream envelope with a round plain smooth red wax seal in the middle, lying at a slight angle, a grey goose feather quill beside it", "cream paper, red wax, grey feather"),
    "lady": ("One lady alone, standing, in a long high-waisted dress and a shawl of the year 1800, holding one red rose, looking to the side", "a pale rose pink dress, a sage green shawl, brown hair"),
}
LOOKS = {
    "print": "Antique hand-coloured copperplate engraving from about 1840, fine black engraved lines and cross-hatching, tinted by hand with a few flat pale watercolour washes that stay inside the lines, aged cream paper filling the whole background. {}. Coloured simply: {}.",
    "tattoo": "Traditional old-school sailor tattoo flash painting, thick confident black outlines, solid black shading that fades in soft whip strokes, flat bold red, mustard yellow, bottle green and a little blue, on plain warm tea-stained paper filling the whole background. {}.",
    "wood": "Hand-carved and hand-painted wooden folk art relief, visible chisel marks and wood grain, chipped old paint, fixed to a dark sea-green painted wooden board that fills the whole picture to every edge, soft warm light from the upper left. No frame, no box, no lamp. The carving shows: {}. Painted simply: {}.",
}
if __name__ == "__main__":
    for seed in (1, 2, 3):
        for look, words in LOOKS.items():
            for card, (scene, colours) in SCENES.items():
                f = f"{OUT}{look}-{card}-{seed}.png"
                if os.path.exists(f):
                    continue
                r = subprocess.run(["limn", "generate", "-m", "flux-2-klein-4b", "-s", "832x1216", "--seed", str(seed), "-o", f, "--", words.format(scene, colours) + END], capture_output=True, text=True)
                if r.returncode:
                    print(f, "failed")
