/**
 * Section 6, Reacting Only One Group. 4-Aminophenol and acetic anhydride give paracetamol (acetaminophen), through nitrogen (Clayden,
 * Organic Chemistry, ch. 23). Silyl chlorides cover an OH and fluoride uncovers it; the Si-F bond, about 580 kJ/mol, is one of the strongest
 * single bonds, Si-O about 450 (ch. 23; CRC Handbook). Acetals cover ketones from bases, hydrides and Grignard reagents, and the acetal of
 * 5-bromo-2-pentanone gives a usable Grignard reagent (ch. 23).
 */
const D = 'drawing';
const add = (nu, c, o) => [{ from: `${nu}:lp`, to: c }, { from: `${c}-${o}`, to: o }];
const swap = add;
const give = (x, h, via, c, o) => [{ from: `${x}-${h}`, to: c, via }, { from: `${c}-${o}`, to: o }];
const proton = (b, h, x) => [{ from: `${b}:lp`, to: h }, { from: `${x}-${h}`, to: x }];
const push = (x, c, lg) => [{ from: `${x}:lp`, to: `${c}-${x}` }, { from: `${c}-${lg}`, to: lg }];
const lonely = re => p => p.arrows.length === 1 && re.test(p.arrows[0].to);
const FIVE = 'That carbon would now have five bonds. A second pair has to move off it in the same step.';
const TWOH = 'Hydrogen would now have two bonds, and it can hold only one.';

export default {
  id: 'selective',
  stages: [
    {
      idea: 'faster', title: 'Enough for One', kind: 'arrows', cloud: false,
      lead: [
        { text: 'Two groups in one molecule may both react with a reagent. If only enough is added for one of them, the faster group uses it up and the other is left as it was.', mols: { m: 'CC(=O)CCC(=O)Cl' }, cloud: false },
        { text: 'Making one group react while another is left alone is called **chemoselectivity**.', mols: { m: 'CC(=O)CCC(=O)NC' }, cloud: false }
      ],
      mols: { a: 'CC(=O)C1CCC(C=O)CC1', h: '[BH4-]' }, place: { h: { atom: 'h.B1', aside: true } },
      prompt: 'Only enough $\\ce{BH4-}$ is added to reduce one group of this molecule. Draw the arrows for the step in which hydride adds.',
      answer: { steps: [give('h.B1', 'h.B1h1', 'h.B1h1', 'a.C7', 'a.O2')] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'a.C2'), msg: 'That carbonyl would react if it were alone. But it has a carbon on each side, and the other one does not.' },
        { when: lonely(/^a\.C7$/), msg: FIVE },
        { when: p => p.arrows.some(a => /^a\.O/.test(a.to) && /^h\./.test(a.from)), msg: 'Oxygen is already rich in electrons. Hydride goes to the end of the double bond that is short of them.' }
      ],
      hints: ['Look at the two carbonyls and at what stands beside each.', 'Compare how readily each takes a pair.', 'The carbonyl with fewer carbon neighbors is faster, and it uses up the hydride.'],
      reward: { text: 'The aldehyde reacted first and used up the hydride. The ketone is still there, although it would have reacted if more had been added.' },
      slips: [{ payload: { arrows: [{ from: 'h.B1-h.B1h1', to: 'a.C2' }, { from: 'a.C2-a.O1', to: 'a.O1' }] } }, { payload: { arrows: [{ from: 'h.B1-h.B1h1', to: 'a.C7' }] } }, { payload: { arrows: [{ from: 'h.B1-h.B1h1', to: 'a.O2' }] } }]
    },
    {
      idea: 'faster', title: 'Two Bromines', kind: 'arrows', cloud: false,
      mols: { a: 'BrCC(C)(C)CCCBr', n: 'C[S-]' }, place: { n: { atom: 'n.S1', aside: true } },
      prompt: 'Only enough of this ion is added to replace one bromine. Draw the arrows for the faster reaction.',
      answer: { steps: [swap('n.S1', 'a.C7', 'a.Br2')] },
      misses: [
        { when: p => p.arrows.some(a => a.to === 'a.C1'), msg: 'That carbon has two hydrogens on it, like the other one. But look at what stands on the carbon next to it.' },
        { when: lonely(/^a\.C7$/), msg: FIVE },
        { when: p => p.arrows.length === 1 && /Br\d$/.test(p.arrows[0].to), msg: 'If bromide left by itself here, the positive carbon would have only one carbon beside it. Its energy is too high.' }
      ],
      hints: ['Look at the way in from behind each carbon with bromine.', 'Compare the groups on the carbons next door.', 'Both leaving groups are the same, so the more open carbon decides.'],
      reward: { text: 'The leaving groups are the same, so the way in decided. Three carbon groups on the neighbor block the attack at the other end.' },
      slips: [{ payload: { arrows: swap('n.S1', 'a.C1', 'a.Br1') } }, { payload: { arrows: [{ from: 'n.S1:lp', to: 'a.C7' }] } }, { payload: { arrows: [{ from: 'a.C7-a.Br2', to: 'a.Br2' }] } }]
    },
    {
      idea: 'faster', title: 'How a Fever Medicine Forms', kind: 'arrows', cloud: false,
      mols: { p: 'NC1=CC=C(O)C=C1', y: 'CC(=O)OC(C)=O' }, place: { y: { atom: 'y.C2', aside: true } },
      prompt: 'One group of the ring attacks the other molecule. Draw three steps, ending when the medicine has no charge.',
      answer: { steps: [add('p.N1', 'y.C2', 'y.O1'), push('y.O1', 'y.C2', 'y.O2'), proton('y.O2', 'p.N1h1', 'p.N1')] },
      misses: [
        { when: { step: 0, from: 'p.O1:lp' }, msg: 'Oxygen has pairs to give too, but it pulls harder on them than its rival on the other side of the ring does.' },
        { when: { step: 0, to: 'y.O2' }, msg: 'The group leaves in the second step. First the pi pair of the carbonyl moves up on to oxygen.' },
        { when: { step: 1, to: 'p.N1' }, msg: 'That displaces the newcomer back out. Compare how well the two groups on that carbon leave.' },
        { when: lonely(/^y\.C[23]$/), msg: FIVE },
        { when: lonely(/h\d+$/), msg: TWOH }
      ],
      hints: ['Look at the two groups on the ring that have a lone pair.', 'Compare how strongly each atom holds its pair.', 'The atom that holds its pair more loosely attacks, a group is displaced, and that ion then takes the extra proton.'],
      reward: { text: 'Nitrogen attacked, because it holds its pair more loosely than oxygen does. The product is an amide, and its $\\ce{OH}$ is untouched. It is sold for fever and pain.' },
      slips: [{ payload: { arrows: add('p.O1', 'y.C2', 'y.O1') } }, { payload: { arrows: [{ from: 'p.N1:lp', to: 'y.C2' }] } }, { step: 1, payload: { arrows: [{ from: 'y.O1:lp', to: 'y.C2-y.O1' }, { from: 'y.C2-p.N1', to: 'p.N1' }] } }]
    },
    {
      idea: 'protect', title: 'When the Wrong One Is Faster', kind: 'pick', touch: ['atom'], one: true, cloud: false,
      lead: [
        { text: 'Sometimes the group that has to stay is the one that reacts faster. It is then changed first into something that does not react, and changed back at the end. Such a cover is a **protecting group**.', mols: { m: 'CC(=O)CCC=O' }, cloud: false },
        { text: 'An acetal covers a carbonyl well. It has no double bond to oxygen, so hydrides, bases and Grignard reagents leave it alone. Acid and water bring the carbonyl back.', mols: { m: 'CCC1(CC)OCCO1' }, cloud: false }
      ],
      mols: { a: 'CC(=O)CC(C)(C)CC(=O)OC' },
      prompt: '$\\ce{AlH4-}$ should turn only the ester of this molecule into an alcohol. Which carbon has to be covered first?',
      answer: { sites: ['a.C2'] },
      after: { mols: { a: 'CC1(CC(C)(C)CC(=O)OC)OCCO1' }, cloud: false },
      misses: [
        { when: { site: 'a.C8' }, msg: 'That is the carbon of the ester, the group that has to react. Covered, it would be the one left alone.' },
        { when: p => /^a\.O/.test(p.sites[0]), msg: 'The question asks for a carbon. Tap the carbon of the group you mean.' },
        { when: p => /^a\./.test(p.sites[0]), msg: 'Hydride does nothing to that atom, because it has no double bond to oxygen. It needs no cover.' }
      ],
      hints: ['Look for every group in this molecule that $\\ce{AlH4-}$ reduces.', 'Compare those groups with the one that has to change.', 'What reacts with the reagent but has to come through unchanged needs a cover.'],
      reward: { text: 'The ketone would be reduced even faster than the ester, so it is covered as an acetal first. Now only the ester is left for hydride to reach.' },
      slips: [{ payload: { sites: ['a.C8'] } }, { payload: { sites: ['a.C5'] } }, { payload: { sites: ['a.O1'] } }]
    },
    {
      idea: 'protect', title: 'Cover the OH', kind: 'arrows', cloud: false,
      lead: [
        { text: 'A Grignard reagent is a strong base as well. It takes the proton of an $\\ce{OH}$ at once and is used up, before it can add to a carbonyl.', mols: { g: 'C[Mg]Br', m: 'CCO' }, place: { m: { atom: 'm.O1h1', to: 'g.C1', away: 'g.C1h1' } }, cloud: false, play: [[{ from: 'g.C1-g.Mg1', to: 'm.O1h1', via: 'g.C1' }, { from: 'm.O1-m.O1h1', to: 'm.O1' }]] },
        { text: 'So the hydrogen of the $\\ce{OH}$ is first replaced by silicon with three carbon groups on it. That cover has no proton to give.', mols: { m: 'CCO[Si](C)(C)C' }, cloud: false }
      ],
      mols: { s: 'C[Si](C)(C)Cl', a: 'CC(=O)CCCO', b: 'CCN(CC)CC' }, place: { a: { atom: 'a.O2', to: 's.Si1', away: 's.Cl1' }, b: { atom: 'b.N1', to: 'a.O2h1' } },
      prompt: 'Put the silicon cover on this molecule, so that a Grignard reagent can add to its ketone. Draw both steps.',
      answer: { steps: [swap('a.O2', 's.Si1', 's.Cl1'), proton('b.N1', 'a.O2h1', 'a.O2')] },
      misses: [
        { when: p => p.arrows.some(a => a.from === 'a.O1:lp'), msg: 'That is the oxygen of the ketone, which has no proton to be covered. Look for the oxygen with a hydrogen.' },
        { when: p => p.arrows.some(a => a.from === 'b.N1:lp' && a.to === 's.Si1'), msg: 'That puts nitrogen on silicon. The cover has to end up on the $\\ce{OH}$.' },
        { when: { step: 0, to: 'a.O2h1' }, msg: 'That base is too weak to take the proton of an alcohol yet. It leaves readily once oxygen has a positive charge.' },
        { when: lonely(/^s\.Si1$/), msg: 'Chlorine is still joined to silicon. In a substitution its pair has to leave as the new one comes in.' },
        { when: lonely(/h\d+$/), msg: TWOH }
      ],
      hints: ['Look for the oxygen that holds a hydrogen, and for the leaving group on silicon.', 'Compare this with an alcohol that is turned into a sulfonate.', 'Oxygen replaces chlorine on silicon, and then the base takes the proton that oxygen no longer holds tightly.'],
      reward: { text: 'The $\\ce{OH}$ no longer has a hydrogen to give. A Grignard reagent can now add to the ketone, and the cover comes off afterward.' },
      slips: [{ payload: { arrows: [{ from: 'a.O2:lp', to: 's.Si1' }] } }, { payload: { arrows: proton('b.N1', 'a.O2h1', 'a.O2') } }, { step: 1, payload: { arrows: [{ from: 'b.N1:lp', to: 'a.O2h1' }] } }]
    },
    {
      idea: 'limit', title: 'Two Different Alcohols', kind: 'pick', touch: ['atom'], cloud: false,
      mols: { a: 'OCC1CCC(C)(O)CC1' },
      prompt: 'Plenty of $\\ce{CrO3}$ in acid water is added. Tap every hydrogen that leaves its carbon.',
      answer: { sites: ['a.C1h1', 'a.C1h2'] },
      misses: [
        { when: p => p.sites.some(s => /^a\.O/.test(s)), msg: 'You marked an atom on oxygen, or oxygen itself. The question asks for hydrogens that sit on carbon.' },
        { when: p => p.sites.some(s => /^a\.C(4|6|7|8)h/.test(s)), msg: 'One hydrogen you marked is on a carbon without an $\\ce{OH}$. Chromium is joined to no oxygen there.' },
        { when: p => p.sites.some(s => !/h\d+$/.test(s)), msg: 'You marked an atom that is not a hydrogen.' },
        { when: p => p.sites.some(s => /^a\.C(2|3|5)h/.test(s)), msg: 'One hydrogen you marked is on a carbon without an $\\ce{OH}$. Chromium is joined to no oxygen there.' },
        { when: p => p.sites.length < 2, msg: 'That one leaves, but the reaction does not stop there. Think about what an aldehyde does in acid water.' }
      ],
      hints: ['Look at the two carbons that hold $\\ce{OH}$.', 'Compare the hydrogens on each of them.', 'Follow each alcohol as far as it can go, and count a hydrogen for every step.'],
      reward: { text: 'The alcohol at the end lost both of its hydrogens and became an acid. The other alcohol has no hydrogen on its carbon, so it was left alone.' },
      slips: [{ payload: { sites: ['a.C1h1'] } }, { payload: { sites: ['a.C1h1', 'a.O1h1'] } }, { payload: { sites: ['a.C1h1', 'a.C4h1'] } }]
    },
    {
      idea: 'protect', title: 'One Cover Comes Off', kind: 'arrows', cloud: false,
      lead: [{ text: 'The bond between silicon and fluorine is among the strongest single bonds there are. A fluoride ion attacks silicon and takes it off, and it hardly touches anything else.', mols: { m: 'C[Si](C)(C)F' }, cloud: false }],
      mols: { a: 'C[Si](C)(C)OCCC1(C)OCCO1', f: '[F-]', w: 'O' }, place: { f: { atom: 'f.F1', aside: true }, w: { atom: 'w.O1', aside: true } },
      prompt: 'This molecule wears two covers. Fluoride takes one of them off, and water then gives a proton. Draw both steps.',
      answer: { steps: [swap('f.F1', 'a.Si1', 'a.O1'), proton('a.O1', 'w.O1h1', 'w.O1')] },
      misses: [
        { when: { step: 0, to: 'a.C6' }, msg: 'That is the acetal. Its carbon is crowded, and neither oxygen leaves unless acid has given it a proton.' },
        { when: { step: 0, to: 'w.O1h1' }, msg: 'Fluoride is only a weak base. Look for the atom it makes a very strong bond with.' },
        { when: p => p.arrows.some(a => /^a\.C[123]$/.test(a.to)), msg: 'That would displace one of the small carbon groups or pair with carbon. The group that leaves has to be the one with oxygen.' },
        { when: lonely(/^a\.Si1$/), msg: 'The cover is still joined to oxygen. That bond has to break, and its pair has to go somewhere.' },
        { when: lonely(/h\d+$/), msg: TWOH }
      ],
      hints: ['Look for the two covers, and for the atom at the center of each.', 'Compare which of those atoms makes a very strong bond with fluorine.', 'A new bond forms on that atom as its bond to oxygen breaks, and the oxygen then needs a proton.'],
      reward: { text: 'Fluoride took the silicon cover and the $\\ce{OH}$ is back. The acetal stays until acid and water are added, so each cover comes off when it is time.' },
      slips: [{ payload: { arrows: [{ from: 'f.F1:lp', to: 'a.C6' }, { from: 'a.C6-a.O2', to: 'a.O2' }] } }, { payload: { arrows: [{ from: 'f.F1:lp', to: 'a.Si1' }] } }, { step: 1, payload: { arrows: [{ from: 'a.O1:lp', to: 'w.O1h1' }] } }]
    },
    {
      idea: 'order', title: 'Which Comes First?', kind: 'choice', view: D, stack: true, cloud: false,
      lead: [{ text: 'A reagent meets every group that is in the flask when it is added. So for each step of a plan, ask what the molecule holds at that moment, and which of its groups will react.', mols: { a: 'CC(O)CC=O' }, view: D, cloud: false }],
      mols: { a: 'CC(O)C1CCCCC1', b: 'CC(C)(O)C1CCCCC1' }, tags: { a: 'start', b: 'product' },
      prompt: 'Which order of steps turns the first molecule into the second? Acid water is added at the end.',
      options: [
        { id: 'grignard', label: '$\\ce{CH3MgBr}$, then $\\ce{CrO3}$' },
        { id: 'reduce', label: '$\\ce{BH4-}$, then $\\ce{CH3MgBr}$' },
        { id: 'right', label: '$\\ce{CrO3}$, then $\\ce{CH3MgBr}$' }
      ],
      answer: { choice: 'right' },
      misses: [
        { when: { choice: 'grignard' }, msg: 'When the Grignard reagent is added first, the molecule holds an $\\ce{OH}$ and no carbonyl. Think about what the reagent does with an $\\ce{OH}$.' },
        { when: { choice: 'reduce' }, msg: 'The start has no carbonyl for hydride to reduce, so after that step it is still an alcohol.' }
      ],
      hints: ['Look at what the product has that the start does not.', 'Compare what the start holds with what a Grignard reagent needs in order to add.', 'A new carbon can be added only once there is a carbonyl to take it.'],
      reward: { text: 'The alcohol was oxidized to a ketone, and only then was there a carbonyl for the Grignard reagent to add to.' },
      slips: [{ payload: { choice: 'grignard' } }, { payload: { choice: 'reduce' } }]
    },
    {
      idea: 'order', title: 'Four Molecules, One Route', kind: 'rank', touch: ['molecule'], stack: true, cloud: false,
      mols: { a: 'CCCC(C)=O', b: 'CCCC=O', c: 'CCCCO', d: 'CCCC(C)O' },
      prompt: 'Each of these is made from the one before it, by two oxidations and one Grignard reagent. Tap them from first to last.',
      answer: { sites: ['c.C1', 'b.C1', 'd.C1', 'a.C1'] },
      misses: [
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has five carbons already, and no step here takes a carbon away.' },
        { when: { first: 'd.C1' }, msg: 'The first one you tapped has five carbons already, and no step here takes a carbon away.' },
        { when: { first: 'b.C1' }, msg: 'Starting from the first one you tapped, one molecule is left over that has as many carbons and is less oxidized.' },
        { when: { first: 'c.C1' }, msg: 'The first one is right. Check what a Grignard reagent needs, and what it leaves behind once acid is added.' }
      ],
      hints: ['Look at the number of carbons in each.', 'Compare how many bonds to oxygen the main carbon has in each.', 'Oxidation adds bonds to oxygen, and the Grignard reagent adds a carbon and turns a carbonyl into an alcohol.'],
      reward: { text: 'Oxidation made an aldehyde, the Grignard reagent added a carbon and left an alcohol, and a second oxidation made the ketone.' },
      slips: [{ payload: { sites: ['a.C1', 'd.C1', 'b.C1', 'c.C1'] } }, { payload: { sites: ['b.C1', 'c.C1', 'd.C1', 'a.C1'] } }, { payload: { sites: ['c.C1', 'b.C1', 'a.C1', 'd.C1'] } }]
    },
    {
      idea: 'order', title: 'A Route With a Cover', kind: 'rank', touch: ['molecule'], stack: true, view: D, cloud: false,
      lead: [{ text: 'Magnesium metal can slip in between a carbon and a bromine. That is how a Grignard reagent is made.', mols: { m: 'CC[Mg]Br' } }],
      mols: { a: 'CC1(CCC[Mg]Br)OCCO1', b: 'CC(=O)CCCBr', c: 'CC(=O)CCCC(C)O', d: 'CC1(CCCBr)OCCO1' },
      prompt: 'A Grignard reagent is made here inside a molecule that also has a ketone. Tap the molecules from the first to the last.',
      answer: { sites: ['b.C1', 'd.C1', 'a.C1', 'c.C1'] },
      misses: [
        { when: { first: 'c.C1' }, msg: 'The first one you tapped has two carbons more than the others apart from their covers, so something has been added to it.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped already holds magnesium and a cover. Each of those took a step to put there.' },
        { when: { first: 'd.C1' }, msg: 'The first one you tapped already wears a cover, which took a step to put there.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. Next, ask what the Grignard reagent would do if a ketone were in the flask with it.' }
      ],
      hints: ['Look for the ketone and its cover in each drawing.', 'Compare which molecules hold bromine, magnesium, or neither.', 'The cover has to be on before magnesium goes in, and it comes off when the work is done.'],
      reward: { text: 'The ketone was covered, magnesium went in, and the reagent added to an aldehyde of two carbons. Acid water at the end gave the $\\ce{OH}$ its proton and took the cover off.' },
      slips: [{ payload: { sites: ['c.C1', 'a.C1', 'd.C1', 'b.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'd.C1', 'c.C1'] } }, { payload: { sites: ['d.C1', 'a.C1', 'b.C1', 'c.C1'] } }]
    }
  ]
};
