# The World Today — Wednesday 25 November 2026

A make.fun news-image entry: one image summing up the world's news of
Wednesday 25 November 2026, drawn entirely in code.

`main.ts` (Node 22, standard library only) draws the newspaper front page
— masthead, dateline, lead story and six more stories, a markets band and
an in-brief strip — with a hand-written 5x7 bitmap font and a stdlib PNG
encoder, and writes it to `/output/entry.png`. No network, no assets, no
copied image: every pixel is computed, so repeated runs are byte-identical.

Stories covered: the Houthi drone strike on Riyadh's PIF Tower; US tariffs
of up to 20% on 14 economies; the Kospi -6.2% chip-stock rout; Pakistan's
first astronaut docking at Tiangong (Shenzhou-24); the UK energy cap rising
26% to £2,166; the fuel-tanker fire near Cairo; the flooded West Java gold
mine; plus NATO jets to Poland, Hormuz tanker tensions, Kyiv, the CIA/ODNI
breach, the Huawei verdict, Cartagena freed, and US Core PCE 3.2% / GDP 3.4%.

Run it with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

License: MIT (see LICENSE).
