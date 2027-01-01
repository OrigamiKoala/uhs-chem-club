/**
 * Section 7, More From the Next Carbon. Enol in cyclohexanone at rest: about 4 in ten million, and in most simple ketones less than that (Clayden,
 * 2nd ed., ch. 20; Keeffe, Kresge and Schepp, J. Am. Chem. Soc. 1990, 112, 4862). The last ring is the Wieland-Miescher ketone (Org. Synth. 1985, 63, 26). The
 * phosphorus reagent closes a ring of four with the carbonyl in one step (Byrne and Gilheany, Chem. Soc. Rev. 2013, 42, 6670); it is drawn with
 * methyl groups on phosphorus, where a real flask mostly has benzene rings.
 */
const D = 'drawing'; const proton = (b, h, x) => [{ from: `${b}:lp`, to: h }, { from: `${x}-${h}`, to: x }];
const add = (nu, c, o) => [{ from: `${nu}:lp`, to: c }, { from: `${c}-${o}`, to: o }];
const push = (x, c, lg) => [{ from: `${x}:lp`, to: `${c}-${x}` }, { from: `${c}-${lg}`, to: lg }];
/** The pair of an enolate or an enol, pushed out through its double bond to `t`. */
const reach = (o, c, ca, t) => [{ from: `${o}:lp`, to: `${c}-${o}` }, { from: `${c}-${ca}`, to: t, via: ca }];
const goes = (p, from, to) => p.arrows.some(a => (!from || from.test(a.from)) && (!to || to.test(a.to)));

export default {
  id: 'nextcarbon',
  stages: [
    {
      idea: 'enol', title: 'The Other Form', kind: 'arrows',
      lead: [
        { text: 'A ketone has a second form, in which a hydrogen has moved from the next carbon to oxygen. An $\\ce{OH}$ now sits on a carbon of a double bond. This form is an **enol**.', mols: { a: 'CC(=O)C', b: 'CC(O)=C' }, view: D, stack: true, tags: { a: 'ketone', b: 'enol' } },
        { text: 'The two forms change into each other all the time, and a trace of acid or base speeds it up. In most simple ketones fewer than one molecule in a hundred thousand is an enol at any moment.', mols: { b: 'CC(O)=C' } }
      ],
      mols: { a: 'O=C1CCCCC1', h: '[OH3+]' }, place: { h: { atom: 'h.O1h1', to: 'a.O1' } },
      prompt: 'Draw the two steps by which acid turns this ketone into its enol.',
      answer: {
        steps: [proton('a.O1', 'h.O1h1', 'h.O1'), [{ from: 'h.O1:lp', to: 'a.C2h1' }, { from: 'a.C2-a.C2h1', to: 'a.C1-a.C2' }, { from: 'a.C1-a.O1', to: 'a.O1' }]]
      },
      misses: [
        { when: { step: 0, to: 'a.C2h1' }, msg: 'Water does take that hydrogen, but only weakly from a neutral ketone. Let the acid act on the oxygen first.' },
        { when: p => p.arrows.length === 1 && goes(p, null, /^a\.C2h/), msg: 'The hydrogen leaves without its pair. Show where that pair goes, and what gives way for it.' },
        { when: { step: 1, to: 'a.C1' }, msg: 'Water could add there, and it does. But that gives a carbon with two $\\ce{OH}$ groups, not an enol.' }
      ],
      hints: ['Compare the two forms on the lesson card: which atom gains a hydrogen, and which one loses it?', 'The acid acts on the atom with lone pairs first, as it does when water adds to a carbonyl.', 'In the second step a base takes the hydrogen, its pair becomes a double bond, and a pair returns to oxygen.'],
      reward: { text: 'Oxygen gained a proton, and the next carbon lost one. The acid is given back, so a trace of it is enough.' },
      slips: [{ payload: { arrows: [{ from: 'h.O1:lp', to: 'a.C2h1' }] } }, { payload: { arrows: [{ from: 'a.O1:lp', to: 'h.O1h1' }] } }, { step: 1, payload: { arrows: [{ from: 'h.O1:lp', to: 'a.C1' }, { from: 'a.C1-a.O1', to: 'a.O1' }] } }]
    },
    {
      idea: 'enol', title: 'Bromine Meets an Enol', kind: 'arrows',
      mols: { e: 'C=C(O)C1=CC=CC=C1', x: 'BrBr' }, place: { x: { atom: 'x.Br1', to: 'e.C1', gap: 3 } },
      prompt: 'Bromine reacts with this enol. Draw the step that makes the new bond, then the step that frees the carbonyl.',
      answer: { steps: [[...reach('e.O1', 'e.C2', 'e.C1', 'x.Br1'), { from: 'x.Br1-x.Br2', to: 'x.Br2' }], proton('x.Br2', 'e.O1h1', 'e.O1')] },
      misses: [
        { when: p => goes(p, /C2-e\.C1|C1-e\.C2/, /^x\.Br/) && !goes(p, /^e\.O1:lp/), msg: 'The pi pair does reach bromine. But that leaves the carbon beside oxygen short of a pair, and oxygen can supply one in the same step.' },
        { when: p => goes(p, /^e\.O1:lp/, /^x\.Br/), msg: 'That puts bromine on oxygen. The new bond forms at the carbon at the far end of the double bond.' },
        { when: p => goes(p, /^x\.Br\d:lp/, /^e\.C/), msg: 'The enol is the electron-rich partner here, and it attacks the bromine.' }
      ],
      hints: ['Look at the double bond and at the lone pair right beside it.', 'Compare an enol with an enolate: which carbon of each attacks?', 'Oxygen pushes, the double bond reaches for bromine, and the other bromine leaves with its pair.'],
      reward: { text: 'An enol attacks as an enolate does, with the carbon next to the carbonyl. It needs no charge, because oxygen supplies a pair.' },
      slips: [{ payload: { arrows: [{ from: 'e.C1-e.C2', to: 'x.Br1' }, { from: 'x.Br1-x.Br2', to: 'x.Br2' }] } }, { payload: { arrows: [{ from: 'e.O1:lp', to: 'x.Br1' }, { from: 'x.Br1-x.Br2', to: 'x.Br2' }] } }]
    },
    {
      idea: 'enol', title: 'An Acid That Needs Help', kind: 'pick', touch: ['atom'], one: true, view: D,
      lead: [
        { text: 'In acid, bromine goes on once and stops. Bromine draws electrons away from the carbonyl, so the product forms its next enol more slowly than the ketone did.', mols: { a: 'O=C1CCCCC1Br' }, view: D },
        { text: 'A carboxylic acid forms hardly any enol. $\\ce{PBr3}$ first turns it into $\\smiles{*C(=O)Br}$, which does. Once bromine is on, water brings the acid back. Chemists know this as the Hell–Volhard–Zelinsky reaction.', mols: { a: 'CCC(=O)O', b: 'CCC(=O)Br' }, view: D, stack: true }
      ],
      mols: { a: 'CC(C)CCC(=O)O' }, after: { mols: { a: 'CC(C)CC(Br)C(=O)O' }, view: D },
      prompt: 'This acid is warmed with bromine and a little $\\ce{PBr3}$, then treated with water. Which carbon ends up holding a bromine?',
      answer: { sites: ['a.C5'] },
      misses: [
        { when: { site: 'a.C6' }, msg: 'That carbon does hold a bromine for a while, but water replaces it at the end.' },
        { when: { site: 'a.C2' }, msg: 'That carbon is the most branched, but it is too far from the carbonyl to be part of an enol.' },
        { when: { site: 'a.C4' }, msg: 'That carbon is two places from the carbonyl carbon. An enol has its double bond on the carbon right next to it.' },
        { when: p => /^a\.(C[13]|O)/.test(p.sites[0]), msg: 'No pi pair of the enol ever reaches that atom.' }
      ],
      hints: ['Look for the carbonyl carbon and the hydrogens near it.', 'Compare which carbons of this chain could be at the end of an enol\'s double bond.', 'The bromine joins where the enol attacks from, and water changes only what is on the carbonyl.'],
      reward: { text: 'The bromine is on the carbon next to the acid. Ammonia can take its place there, which is one way to make the molecules that proteins are built from.' },
      slips: [{ payload: { sites: ['a.C6'] } }, { payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C4'] } }]
    },
    {
      idea: 'addpush', title: 'Three Iodines and Out', kind: 'arrows',
      lead: [{ text: 'In base, iodine does not stop at one. Each iodine draws electrons away, so the next hydrogen is taken faster still. A $\\ce{CH3}$ next to a carbonyl ends as $\\ce{CI3}$, and three iodines make that carbon a fair leaving group.', mols: { a: 'CC(=O)C(I)(I)I' }, view: D }],
      mols: { a: 'CCC(=O)C(I)(I)I', n: '[OH-]' }, place: { n: { atom: 'n.O1', to: 'a.C3' } },
      prompt: 'Hydroxide takes this molecule apart, giving $\\ce{CHI3}$. Draw the attack, the loss of the leaving group, and the proton transfer.',
      answer: { steps: [add('n.O1', 'a.C3', 'a.O1'), push('a.O1', 'a.C3', 'a.C4'), proton('a.C4', 'n.O1h1', 'n.O1')] },
      misses: [
        { when: { step: 0, to: 'a.C4' }, msg: 'That carbon is hidden behind three large iodines. The carbonyl carbon is open, and its pi pair can move out of the way.' },
        { when: { step: 1, to: 'n.O1' }, msg: 'That displaces hydroxide, and nothing has changed. One other group on this carbon leaves as readily.' },
        { when: { step: 1, to: 'a.C2' }, msg: 'That carbon has nothing to steady a negative charge. Compare it with the carbon that holds three iodines.' }
      ],
      hints: ['Look at the carbonyl carbon and the two carbons it is joined to.', 'Compare this with hydroxide and an ester: which group stands where the ester has its oxygen?', 'The carbon with three iodines leaves with its pair, and then it takes the proton of the new acid.'],
      reward: { text: 'The molecule lost one carbon as $\\ce{CHI3}$, a yellow solid, and became an acid one carbon shorter. Only a carbonyl with a $\\ce{CH3}$ beside it can do this.' },
      slips: [{ payload: { arrows: [{ from: 'n.O1:lp', to: 'a.C4' }, { from: 'a.C4-a.I1', to: 'a.I1' }] } }, { payload: { arrows: [{ from: 'n.O1:lp', to: 'a.C3' }] } }, { step: 1, payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C3-a.O1' }, { from: 'a.C3-a.C2', to: 'a.C2' }] } }]
    },
    {
      idea: 'alpha', title: 'Put a Chain On', kind: 'arrows',
      lead: [{ text: 'A very strong base such as $\\smiles{CC(C)[N-]C(C)C}$ turns every molecule of a ketone into its enolate at once. No ketone is left for the enolate to attack, so it can be given another electrophile: a carbon that holds a leaving group.', mols: { a: 'CC(C)[N-]C(C)C' } }],
      mols: { a: 'CC(=O)C(C)(C)C', b: 'CC(C)[N-]C(C)C', r: 'C=CCBr' }, place: { b: { atom: 'b.N1', to: 'a.C1h1' }, r: { aside: true } },
      prompt: 'Draw two steps: the base makes the enolate, and the enolate displaces bromide from the other molecule.',
      answer: { steps: [[{ from: 'b.N1:lp', to: 'a.C1h1' }, { from: 'a.C1-a.C1h1', to: 'a.C1-a.C2' }, { from: 'a.C2-a.O1', to: 'a.O1' }], [...reach('a.O1', 'a.C2', 'a.C1', 'r.C3'), { from: 'r.C3-r.Br1', to: 'r.Br1' }]] },
      misses: [
        { when: p => goes(p, /^b\.N1:lp/, /^a\.C2$/), msg: 'That nitrogen carries two branched groups, which keep it away from a carbon. It can still reach a small hydrogen.' },
        { when: p => goes(p, /^b\.N1:lp/, /^r\./), msg: 'That would use the base up on the bromide. It meets the hydrogens beside the carbonyl first, before the bromide is added.' },
        { when: p => goes(p, /^b\.N1:lp/, /^a\.C[456]h/), msg: 'The pair left there could not reach the carbonyl, so oxygen could not share the charge.' },
        { when: { step: 1, from: 'a.O1:lp', to: 'r.C3' }, msg: 'That joins the chain to oxygen. The new bond here is from carbon to carbon.' }
      ],
      hints: ['Look for the hydrogens that stand on a carbon next to the carbonyl.', 'Compare the two sides of the carbonyl: only one has a hydrogen to lose.', 'The carbon of the enolate attacks the carbon that holds bromine, as in $S_N2$.'],
      reward: { text: 'The enolate\'s carbon took the place of bromide, and the chain is three carbons longer. This works best where $S_N2$ works best: at a carbon with room.' },
      slips: [{ payload: { arrows: [{ from: 'b.N1:lp', to: 'a.C2' }, { from: 'a.C2-a.O1', to: 'a.O1' }] } }, { payload: { arrows: [{ from: 'b.N1:lp', to: 'r.C3' }, { from: 'r.C3-r.Br1', to: 'r.Br1' }] } }, { step: 1, payload: { arrows: [{ from: 'a.O1:lp', to: 'r.C3' }, { from: 'r.C3-r.Br1', to: 'r.Br1' }] } }]
    },
    {
      idea: 'far', title: 'In at the Far End', kind: 'arrows',
      lead: [
        { text: 'When a C=C stands next to a carbonyl, the carbonyl draws electrons through it. By resonance the far carbon of the C=C is short of electrons too, so a nucleophile can attack there.', mols: { a: 'CC=CC(C)=O' }, play: [[{ from: 'a.C2-a.C3', to: 'a.C3-a.C4' }, { from: 'a.C4-a.O1', to: 'a.O1' }]] },
        { text: 'An enolate that shares its charge between two carbonyls is a mild nucleophile. It goes to that far carbon, and its attack there is a **Michael addition**.', mols: { n: 'CC([O-])=CC(C)=O' } }
      ],
      mols: { n: '[O-]C(C)=CC(C)=O', a: 'C=CC(C)=O' }, place: { a: { atom: 'a.C1', to: 'n.C3', gap: 3.1 } },
      prompt: 'This enolate adds to the far end of the other molecule. Draw the arrows, all in one step.',
      answer: { steps: [[...reach('n.O1', 'n.C1', 'n.C3', 'a.C1'), { from: 'a.C1-a.C2', to: 'a.C2-a.C3' }, { from: 'a.C3-a.O1', to: 'a.O1' }]] },
      misses: [
        { when: p => goes(p, null, /^a\.C3$/), msg: 'That is the carbonyl carbon. The attack there runs back again, and the question asks for the far end.' },
        { when: p => goes(p, null, /^a\.C2$/), msg: 'The pair would end on a carbon from which it can move no further. Attacked at the other end, it can go on to the oxygen.' },
        { when: p => goes(p, null, /^a\.C1$/) && p.arrows.length < 4, msg: 'The attack is at the right carbon. Every pair it pushes along has to be shown, as far as the oxygen of the carbonyl.' }
      ],
      hints: ['Number the atoms from the oxygen of the carbonyl out to the end of the C=C.', 'Compare where the pair ends up after attack at each carbon of the C=C.', 'Four pairs move: two in the enolate, and two in the molecule it attacks.'],
      reward: { text: 'The pair ran from one oxygen to the other, through the new bond. The product is an enolate, and a proton turns it into a ketone.' },
      slips: [{ payload: { arrows: [{ from: 'n.O1:lp', to: 'n.C1-n.O1' }, { from: 'n.C1-n.C3', to: 'a.C3' }, { from: 'a.C3-a.O1', to: 'a.O1' }] } }, { payload: { arrows: [{ from: 'n.O1:lp', to: 'n.C1-n.O1' }, { from: 'n.C1-n.C3', to: 'a.C1' }, { from: 'a.C1-a.C2', to: 'a.C2' }] } }]
    },
    {
      idea: 'far', title: 'Nitrogen Does the Pushing', kind: 'arrows',
      lead: [{ text: 'With an amine that holds only one hydrogen, a ketone gives $\\smiles{*N(*)C=C}$, as you have seen. Nitrogen pushes its pair into the C=C as the oxygen of an enolate does. Afterward, acid and water bring the ketone back.', mols: { e: 'CN(C)C(C)=C' } }],
      mols: { e: 'C1CCCN1C2=CCCCC2', a: 'C=CC(=O)OC' }, place: { a: { atom: 'a.C1', to: 'e.C6', gap: 3.1 } },
      prompt: 'This nucleophile has no charge. Draw the arrows that join it to the far end of the ester, all in one step.',
      answer: { steps: [[{ from: 'e.N1:lp', to: 'e.C5-e.N1' }, { from: 'e.C5-e.C6', to: 'a.C1', via: 'e.C6' }, { from: 'a.C1-a.C2', to: 'a.C2-a.C3' }, { from: 'a.C3-a.O1', to: 'a.O1' }]] },
      misses: [
        { when: p => goes(p, /^e\.N1:lp/, /^a\./), msg: 'That puts nitrogen on the chain. Nitrogen gives its pair to the bond beside it, and the carbon at the other end of the C=C attacks.' },
        { when: p => goes(p, null, /^a\.C3$/), msg: 'That is the carbonyl carbon of the ester. The far end of its C=C is the place asked for.' },
        { when: p => goes(p, null, /^a\.C1$/) && !goes(p, /^e\.N1:lp/), msg: 'The carbon beside nitrogen would be left short of a pair. Nitrogen has one to give in the same step.' }
      ],
      hints: ['Look for the lone pair right beside a double bond.', 'Compare this molecule with an enolate: which atom takes the part of its oxygen?', 'The pair runs from nitrogen through the new bond to the oxygen of the other carbonyl.'],
      reward: { text: 'Nitrogen ended with a double bond and a positive charge. Water then takes its place, and the ring is a ketone again, with a chain on the next carbon.' },
      slips: [{ payload: { arrows: [{ from: 'e.N1:lp', to: 'a.C1' }, { from: 'a.C1-a.C2', to: 'a.C2-a.C3' }, { from: 'a.C3-a.O1', to: 'a.O1' }] } }, { payload: { arrows: [{ from: 'e.C5-e.C6', to: 'a.C1' }, { from: 'a.C1-a.C2', to: 'a.C2-a.C3' }, { from: 'a.C3-a.O1', to: 'a.O1' }] } }]
    },
    {
      idea: 'far', title: 'A Second Ring', kind: 'rank', touch: ['molecule'], view: D, stack: 2,
      lead: [{ text: 'A Michael addition can leave a $\\ce{CH3}$ group and a carbonyl the right distance apart for a ring of six. Base makes an enolate at the $\\ce{CH3}$, it attacks inside its own molecule, and water leaves. The two reactions together are called a Robinson annulation.', mols: { a: 'CC(=O)CCC1CCCCC1=O' }, view: D, mark: ['a.C1', 'a.C10'] }],
      mols: { c: 'CC12CCC(=O)CC1(O)CCCC2=O', a: 'CC1C(=O)CCCC1=O', d: 'CC12CCC(=O)C=C1CCCC2=O', b: 'CC(=O)CCC1(C)C(=O)CCCC1=O' },
      prompt: 'Base and $\\smiles{C=CC(C)=O}$ turn one of these molecules into the others, one after another. Tap them in order.',
      answer: { sites: ['a.C1', 'b.C1', 'c.C1', 'd.C1'] },
      misses: [
        { when: { first: 'c.C1' }, msg: 'The first one you tapped already has two rings. Start with the one that has met nothing yet.' },
        { when: { first: 'd.C1' }, msg: 'The first one you tapped already has two rings. Start with the one that has met nothing yet.' },
        { when: { first: 'b.C1' }, msg: 'The first one you tapped holds four carbons that came from the other molecule.' },
        { when: { first: 'a.C1' }, msg: 'The start is right. For the rest, a bond to carbon forms before the ring closes, and the $\\ce{OH}$ has to be there before water can leave.' }
      ],
      hints: ['Count the rings in each molecule, and the carbons outside them.', 'Compare the molecules in pairs, and say what the second has that the first has not.', 'First a chain joins, then a ring closes with an $\\ce{OH}$, and water leaves last.'],
      reward: { text: 'The chain joined at the carbon between two carbonyls. Then its $\\ce{CH3}$ closed the second ring, and the loss of water left a C=C beside the carbonyl.' },
      slips: [{ payload: { sites: ['a.C1', 'c.C1', 'b.C1', 'd.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.C1', 'd.C1'] } }, { payload: { sites: ['d.C1', 'c.C1', 'b.C1', 'a.C1'] } }]
    },
    {
      idea: 'adds', title: 'Phosphorus Takes the Oxygen', kind: 'arrows',
      lead: [
        { text: 'Here a carbon with a lone pair is joined to phosphorus, and the two charges hold each other close. The carbon is a strong nucleophile. Phosphorus makes very strong bonds to oxygen.', mols: { y: 'C[P+](C)(C)[CH2-]' } },
        { text: 'With a carbonyl, the C=O goes and a C=C takes its place. This is the **Wittig reaction**. First carbon joins carbon and oxygen joins phosphorus, in one step. The ring of four that forms then comes apart.', mols: { a: 'CC(=O)C', b: 'CC(=C)C' }, view: D, stack: true }
      ],
      mols: { a: 'O=C1CCCC1', y: 'C[P+](C)(C)[CH2-]' }, place: { y: { atom: 'y.C4', to: 'a.C1' } },
      prompt: 'Draw two steps: both new bonds form, and then the ring of four comes apart into a C=C and a P=O.',
      answer: {
        steps: [
          [{ from: 'y.C4:lp', to: 'a.C1' }, { from: 'a.C1-a.O1', to: 'y.P1', via: 'a.O1' }],
          [{ from: 'y.C4-y.P1', to: 'a.C1-y.C4' }, { from: 'a.C1-a.O1', to: 'a.O1-y.P1' }]
        ]
      },
      misses: [
        { when: p => goes(p, /^y\.C4:lp/, /^a\.O1$/), msg: 'That oxygen is already rich in electrons. The carbon it is joined to is the one that takes a pair.' },
        { when: p => goes(p, /^a\.O1:lp/, /^y\.P1$/), msg: 'Oxygen does join phosphorus. But the pair to use is the pi pair of the C=O, which has to leave the carbonyl carbon anyway.' },
        { when: p => goes(p, null, /^a\.C1$/) && goes(p, null, /^a\.O1$/), msg: 'The attack is right, and the pi pair does go to the oxygen side. Phosphorus stands right there and is short of a pair, so take that pair on to it.' },
        { when: p => p.arrows.length === 1 && goes(p, null, /^a\.C1$/), msg: 'That leaves the carbonyl carbon with five bonds. Its pi pair has to move, and phosphorus is there to take it.' }
      ],
      hints: ['Match up the two molecules: which atom of each is rich in electrons, and which is poor?', 'In the first step two pairs move, one toward each molecule.', 'In the second step, two bonds on opposite sides of the ring break, and their pairs become second bonds of the other two sides.'],
      reward: { text: 'Carbon took the place of oxygen on the carbonyl carbon, and oxygen left with phosphorus. The new double bond is exactly where the C=O was.' },
      slips: [{ payload: { arrows: [{ from: 'y.C4:lp', to: 'a.C1' }] } }, { payload: { arrows: [{ from: 'y.C4:lp', to: 'a.O1' }, { from: 'a.C1-a.O1', to: 'a.C1' }] } }]
    },
    {
      idea: 'adds', title: 'The Double Bond in One Place', kind: 'choice', view: D,
      mols: { a: 'O=C1CCC(C)CC1' }, after: { mols: { a: 'C=C1CCC(C)CC1' }, view: D },
      prompt: 'This ketone has to become $\\smiles{C=C1CCC(C)CC1}$ and no other alkene. Which treatment does it?',
      options: [
        { id: 'mg', label: '$\\ce{CH3MgBr}$, then hot acid' },
        { id: 'wit', label: '$\\smiles{C[P+](C)(C)[CH2-]}$' },
        { id: 'bh', label: '$\\ce{NaBH4}$, then hot acid' },
        { id: 'enol', label: 'Strong base, then $\\ce{CH3I}$' }
      ],
      answer: { choice: 'wit' },
      misses: [
        { when: { choice: 'mg' }, msg: 'That does put the right carbon in the right place, as an alcohol. But when water leaves, most of the double bond forms inside the ring, where it has more carbon groups.' },
        { when: { choice: 'bh' }, msg: 'That makes an alcohol with no new carbon, and hot acid would put a double bond in the ring.' },
        { when: { choice: 'enol' }, msg: 'That puts the new carbon next to the carbonyl. The target has it where the oxygen was.' }
      ],
      hints: ['Compare the target with the ketone: which atom has been exchanged for which?', 'Follow each treatment to its end, and ask where a double bond could form.', 'An elimination has a choice of hydrogens, and the target needs a reaction that has none.'],
      reward: { text: 'The Wittig reaction puts the C=C exactly where the C=O was. An elimination would have moved most of it into the ring, where its energy is lower.' },
      slips: [{ payload: { choice: 'mg' } }, { payload: { choice: 'bh' } }, { payload: { choice: 'enol' } }]
    }
  ]
};
