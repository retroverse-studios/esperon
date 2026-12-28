"""Four cards in three looks, to choose the look of the painted pack from.

    python3 tools/trial.py        paints into art/raw/, which git ignores. `limn` sends the words to an image model.
"""
import os, subprocess

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "art", "raw", "")
os.makedirs(OUT, exist_ok=True)
END=" Only what is described and nothing added, one large simple subject in the middle that reads at a small size, tall upright picture. No text, no letters, no numbers, no signature, no border."
SCENES={
 "ship":"One tall three-masted sailing ship in full sail, seen from the side, on a few curling waves, a small red flag at the top",
 "fox":"One clever red fox sitting upright, facing us with its head tilted and a sly smile, bushy tail curled round its feet",
 "letter":"One single closed cream envelope with a round red wax seal in the middle, lying at a slight angle, a grey goose feather quill beside it",
 "lady":"One lady alone, standing, in a long high-waisted dress and a shawl of the year 1800, holding one red rose, looking to the side",
}
LOOKS={
 "print":"Antique hand-coloured copperplate engraving from about 1840, fine black engraved lines and cross-hatching, delicate washes of watercolour in rose, sage green, sky blue and straw yellow put on by hand, aged cream paper filling the whole background. {}.",
 "tattoo":"Traditional old-school sailor tattoo flash painting, thick confident black outlines, solid black shading that fades in soft whip strokes, flat bold red, mustard yellow, bottle green and a little blue, on plain warm tea-stained paper filling the whole background. {}.",
 "wood":"Photograph of a small hand-carved and hand-painted wooden folk toy, visible chisel marks and wood grain, chipped old paint in sea green, brick red, ochre and cream, standing in a shallow dark green painted wooden box lit by one warm lamp from above. The carving shows: {}.",
}
for seed in (1,2,3):
  for look,l in LOOKS.items():
    for card,c in SCENES.items():
      f=f"{OUT}{look}-{card}-{seed}.png"
      if os.path.exists(f): continue
      r=subprocess.run(["limn","generate","-m","flux-2-klein-4b","-s","832x1216","--seed",str(seed),"-o",f,"--",l.format(c)+END],capture_output=True,text=True)
      if r.returncode: print(f, "failed")
