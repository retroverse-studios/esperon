"""The pack: what each of the 36 cards shows, and the painting of it.

    python3 tools/paint.py [--seed 1] [CARD ...]

A card is its number, 1 to 36. With none given it paints every card that this seed has not
done yet, into art/raw/NN-SEED.png, which git ignores. `limn` sends the words to an image model.
art/picked.json says which seed was chosen for each, and tools/pack.py trims them for the page.

One plain thing on each card, on old paper, and its colours named. Without the colours the model put all
of them on everything.
"""
import argparse, os, subprocess

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(HERE, "art", "raw")
MODEL, SIZE = "flux-2-klein-4b", "832x1216"
LOOK = ("Antique hand-coloured copperplate engraving from about 1840, fine black engraved lines and cross-hatching, tinted by hand with a few flat pale watercolour washes "
        "that stay inside the lines, plain aged cream paper filling the whole background to every edge. {}. Coloured simply: {}. "
        "Only what is described and nothing added, one large simple subject in the middle with empty paper round it, that reads at a small size, tall upright picture. "
        "No text, no letters, no numbers, no signature, no border, no frame.")
SCENES = {
    1: ("One rider on a galloping horse, seen from the side, in a short blue coat, tall boots and a black hat, a leather post bag at the hip", "blue coat, chestnut brown horse, tan bag"),
    2: ("One single large four-leaf clover on a short stem, four round heart-shaped leaves seen from straight above", "fresh green leaves with paler marks"),
    3: ("One tall three-masted sailing ship in full sail, seen from the side, on a few curling waves, a small red flag at the top", "cream sails, a brown hull, blue-green waves"),
    4: ("One old two-storey house, large, filling most of the width of the picture, with a steep tiled roof, a chimney with a curl of smoke, a door in the middle and four windows", "red roof, cream walls, a green door"),
    5: ("One great old oak tree with a wide round crown, a thick trunk and big roots spreading over a little grass", "green leaves, a brown trunk"),
    6: ("Two big rolling clouds one above the other, the upper one pale and the lower one dark, fine slanting rain falling below", "white and slate grey clouds, pale blue rain"),
    7: ("One long snake in loose S-shaped curves, its head raised and its small forked tongue out", "green back with a yellow belly"),
    8: ("One plain closed wooden coffin seen at an angle, a small bunch of white flowers lying on its lid", "honey brown wood, white flowers, green leaves"),
    9: ("One generous bouquet of mixed garden flowers tied with a long ribbon, roses, tulips and daisies", "pink, red, yellow and white flowers, green leaves, a blue ribbon"),
    10: ("One farmer's scythe for cutting hay, seen from the side: one long gently bent wooden pole with two small wooden hand grips on it, and at the bottom end only one single long thin curved steel blade pointing out to the left like a crescent. A small sheaf of cut wheat lies beside it", "grey steel blade, brown wooden pole, straw yellow wheat"),
    11: ("One bundle of thin birch twigs tied tightly in the middle with a cord, standing upright, the twigs spreading out at the top", "brown twigs, a red cord"),
    12: ("Two small songbirds sitting side by side on one twig, facing each other with open beaks as if gossiping", "blue backs and warm orange breasts, green leaves"),
    13: ("One small cheerful child alone, running, in clothes of the year 1800, a large complete round wooden hoop rolling on the ground beside the child, a short stick in one hand", "a pale blue smock, straw yellow hair, red shoes, a brown hoop"),
    14: ("One clever red fox sitting upright, facing us with its head tilted and a sly smile, bushy tail curled round its feet", "russet orange fur, white chest and tail tip, black feet"),
    15: ("One big heavy brown bear standing on all four feet, seen from the side, its head turned to look at us kindly", "warm brown fur, a paler nose"),
    16: ("One very large bright golden eight-pointed star in the middle with fine rays, and seven small golden stars scattered around it, on a soft round patch of pale blue watercolour", "every star golden yellow, the patch pale blue"),
    17: ("One tall white stork standing on one leg in its big round nest of sticks on top of a chimney", "white body, black wing tips, red beak and legs, brown sticks"),
    18: ("One faithful medium-sized hound sitting upright, seen from the side, looking up, a plain collar round its neck", "white coat with brown patches, a red collar"),
    19: ("One tall round stone tower with a pointed roof, a few narrow windows and a small door, standing alone on a rock", "grey stone, a slate blue roof, a little green grass"),
    20: ("One small formal garden with a round stone fountain in the middle, clipped round trees at each side and an open iron gate behind", "green trees and hedges, grey stone, pale blue water, a few pink roses"),
    21: ("One steep high mountain peak with snow on its top, a few small pine trees at its foot, the edges fading softly into the empty paper with no box around it", "grey-blue rock, white snow, dark green trees"),
    22: ("One sandy path that splits into two paths going away left and right over a low grassy mound, one small tree standing in the fork between them, a small vignette whose edges fade softly into the empty paper, no sky, no box around it", "sandy yellow paths, green grass"),
    23: ("Three small mice around one wedge of cheese with holes in it, one mouse on the left, one mouse on the right and one mouse sitting on top", "brown and grey mice, pink ears and tails, yellow cheese"),
    24: ("One large plump heart shape, plain and symmetrical, engraved with fine curved lines that make it look round, nothing else", "deep rose red"),
    25: ("One large plain gold ring standing on its edge, seen at a slight angle, set with one small clear round stone", "gold band, a pale blue stone"),
    26: ("One thick old closed book standing upright at an angle, leather covers with plain metal corners and one metal clasp that is shut, no title", "dark red leather, brass corners and clasp, cream page edges"),
    27: ("One single closed cream envelope with a round plain smooth red wax seal in the middle, lying at a slight angle, a grey goose feather quill beside it", "cream paper, red wax, grey feather"),
    28: ("One bare-headed gentleman alone, standing, short brown hair, in a long tailcoat, tall boots and a cravat of the year 1800, a walking cane in one hand, his face turned to the right side of the picture", "a deep blue coat, cream breeches, brown boots"),
    29: ("One lady alone, standing, in a long high-waisted dress and a shawl of the year 1800, holding one red rose, her face turned to the left side of the picture", "a pale rose pink dress, a sage green shawl, brown hair"),
    30: ("Three tall white lilies in full flower on one straight stem with long leaves", "white flowers with a touch of yellow in the middle, green leaves"),
    31: ("One large round sun with a calm smiling human face, straight and wavy rays all around it", "golden yellow and warm orange"),
    32: ("One large crescent moon with a quiet human face in profile, three small stars beside it", "pale silver yellow moon, a round pale night blue wash of colour behind it"),
    33: ("One large old iron key standing upright, a round ornamental handle at the top and simple teeth at the bottom", "dark grey iron with touches of brass gold"),
    34: ("Two large plump river fish one above the other, filling the picture, the upper one swimming to the left and the lower one swimming to the right, a few small ripples", "silver blue scales, orange-red fins"),
    35: ("One big iron ship's anchor standing upright with a thick rope looped round it", "dark grey iron, straw coloured rope"),
    36: ("One plain weathered stone cross standing on a small grassy mound, a little ivy climbing its foot", "grey stone, green grass and ivy"),
}


def paint(card, seed):
    path = os.path.join(OUT, f"{card:02d}-{seed}.png")
    if not os.path.exists(path):
        r = subprocess.run(["limn", "generate", "-m", MODEL, "-s", SIZE, "--seed", str(seed), "-o", path, "--", LOOK.format(*SCENES[card])], capture_output=True, text=True, timeout=400)
        print(card, "failed" if r.returncode else "painted", flush=True)


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("cards", nargs="*")
    a.add_argument("--seed", type=int, default=1)
    a = a.parse_args()
    os.makedirs(OUT, exist_ok=True)
    for c in map(int, a.cards or SCENES):
        paint(c, a.seed)
