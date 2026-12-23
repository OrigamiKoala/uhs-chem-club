/**
 * Section 3, Substitution on Benzene. Mechanisms and limits as in Clayden, Organic Chemistry, 2nd ed., ch. 21, and OpenStax Organic Chemistry
 * 16.1 to 16.3: a chloroalkane goes on more than once and its chain rearranges, an acid chloride does neither. Reducing the carbonyl
 * beside the ring with zinc in acid is the Clemmensen reduction. Benzene's double bonds sit in one drawing here, so where the other drawing
 * would give a second right answer it is listed in `also`.
 */
const M = s => `$\\smiles{${s}}$`; const Cl3 = '$\\ce{AlCl3}$'; const CH3 = '$\\ce{CH3}$'; const from = (p, re) => p.arrows.some(a => re.test(a.from)); const to = (p, re) => p.arrows.some(a => re.test(a.to));
const BR = 'Br[Br+][Al-](Br)(Br)Br'; const ACYL = 'CC(=O)[Cl+][Al-](Cl)(Cl)Cl';

export default {
  id: 'eas',
  stages: [
    {
      idea: 'eas', title: 'Bromine on Benzene', kind: 'arrows',
      lead: [
        { text: `Benzene reacts only with a very strong electrophile. Here ${Cl3} holds on to one chlorine and draws electrons away from the other, which becomes electron-poor.`, mols: { e: 'Cl[Cl+][Al-](Cl)(Cl)Cl' } },
        { text: 'The ring gives two pi electrons to the electrophile. For a moment it is a carbocation and no longer aromatic. The charge is spread over three carbons.', mols: { m: '[CH+]1C=CC=CC1Cl' }, view: 'drawing' },
        { text: 'A base then takes the proton from the carbon that was attacked, and its pair returns to the ring. This is **electrophilic aromatic substitution**: a hydrogen is replaced, and the ring stays aromatic.', mols: { m: 'ClC1=CC=CC=C1' }, view: 'drawing' }
      ],
      mols: { r: 'C1=CC=CC=C1', e: BR }, place: { e: { atom: 'e.Br1', to: 'r.C1' } },
      prompt: 'Draw the arrows that put bromine on this ring, one step at a time.',
      answer: { steps: [[{ from: 'r.C1-r.C2', to: 'e.Br1', via: 'r.C1' }, { from: 'e.Br1-e.Br2', to: 'e.Br2' }], [{ from: 'e.Br3:lp', to: 'r.C1h1' }, { from: 'r.C1-r.C1h1', to: 'r.C1-r.C2' }]] },
      misses: [
        { when: p => from(p, /e\.Br\d:lp/) && to(p, /r\.C\d$/), msg: 'The ring is electron-rich and this bromine is electron-poor. The pair comes from the ring.' },
        { when: p => from(p, /e\.Br1:lp/), msg: 'That bromine is joined to the ring now. A bromine of the other ion can take the proton.' },
        { when: { step: 1, to: 'r.C2' }, msg: 'That would leave the ring with a gap. Look for the change that makes it aromatic again.' }
      ],
      hints: ['Look for the most electron-poor atom of the bromine complex.', 'Compare the ring after the first step with benzene, and see which carbon has four groups.', 'The pair of that carbon\'s bond to hydrogen can close the gap in the ring.'],
      reward: { text: 'The ring gave a pair to bromine, then got one back when the proton left. It is aromatic again, with bromine where the hydrogen was.' },
      slips: [{ payload: { arrows: [{ from: 'r.C1-r.C2', to: 'e.Br1' }] } }, { payload: { arrows: [{ from: 'e.Br1:lp', to: 'r.C1' }] } }, { step: 1, payload: { arrows: [{ from: 'e.Br3:lp', to: 'r.C2' }] } }]
    },
    {
      idea: 'eas', title: 'A Nitrogen Electrophile', kind: 'arrows',
      mols: { r: 'CC1=CC=C(C)C=C1', e: 'O=[N+]=O', w: 'O' }, place: { e: { atom: 'e.N1', to: 'r.C3' }, w: { aside: true } },
      prompt: 'This nitrogen ion replaces one hydrogen of the ring, and water takes the proton. Draw each step.',
      answer: {
        steps: [[{ from: 'r.C2-r.C3', to: 'e.N1', via: 'r.C3' }, { from: 'e.N1-e.O1', to: 'e.O1' }], [{ from: 'w.O1:lp', to: 'r.C3h1' }, { from: 'r.C3-r.C3h1', to: 'r.C2-r.C3' }]],
        also: [[[{ from: 'r.C7-r.C8', to: 'e.N1', via: 'r.C7' }, { from: 'e.N1-e.O1', to: 'e.O1' }], [{ from: 'w.O1:lp', to: 'r.C7h1' }, { from: 'r.C7-r.C7h1', to: 'r.C7-r.C8' }]]]
      },
      misses: [
        { when: p => from(p, /w\.O1:lp/) && to(p, /e\.N1/), msg: 'Water can attack that nitrogen, but it falls off again. The question is about the step that changes the ring.' },
        { when: p => p.arrows.length === 1 && to(p, /e\.N1/), msg: 'Nitrogen would then have five bonds. One of its bonds to oxygen has to give up a pair.' }
      ],
      hints: ['Look at the bonds that nitrogen already has.', 'Compare the number of bonds at nitrogen before and after the ring attacks it.', 'In the second step, find the ring carbon with four groups and give its pair back to the ring.'],
      reward: { text: 'Nitrogen gave a pair to one oxygen as the ring attacked it. Then water took the proton, and the ring became aromatic again.' },
      slips: [{ payload: { arrows: [{ from: 'r.C2-r.C3', to: 'e.N1' }] } }, { payload: { arrows: [{ from: 'w.O1:lp', to: 'e.N1' }, { from: 'e.N1-e.O1', to: 'e.O1' }] } }]
    },
    {
      idea: 'huckel', title: 'What the Ion Becomes', kind: 'choice', view: 'drawing',
      mols: { a: '[CH+]1C=CC=CC1Cl' },
      prompt: 'This carbocation forms when benzene attacks chlorine. Which product does it turn into?',
      options: [{ id: 'add', mols: { a: 'ClC1C=CC=CC1Cl' } }, { id: 'lost', mols: { a: 'ClC1CC=CC=C1' } }, { id: 'sub', mols: { a: 'ClC1=CC=CC=C1' } }],
      answer: { choice: 'sub' },
      after: { mols: { a: '[CH+]1C=CC=CC1Cl', b: 'Cl[Al-](Cl)(Cl)Cl' }, place: { b: { atom: 'b.Cl1', to: 'a.C6h1' } }, play: [[{ from: 'b.Cl1:lp', to: 'a.C6h1' }, { from: 'a.C6-a.C6h1', to: 'a.C1-a.C6' }]] },
      misses: [
        { when: { choice: 'add' }, msg: 'An alkene would end this way. Here it would leave two carbons with four single bonds and a gap in the ring.' },
        { when: { choice: 'lost' }, msg: 'That needs a hydride from somewhere, and its ring still has a gap.' }
      ],
      hints: ['Look at which of the three products has no gap in its ring.', 'Compare the number of pi electrons that go all the way round in each.', 'Losing a proton and adding an ion are both fast, so the product of lower energy decides.'],
      reward: { text: 'Losing the proton makes the ring aromatic again. Adding chloride would give up the low energy of six shared pi electrons.' },
      slips: [{ payload: { choice: 'add' } }, { payload: { choice: 'lost' } }]
    },
    {
      idea: 'eas', title: 'A New Bond to Carbon', kind: 'arrows',
      lead: [{ text: `With ${Cl3}, a chloroalkane or an acid chloride can put carbon on an aromatic ring. The chlorine leaves with ${Cl3}, and the carbon left behind is the electrophile. This is a **Friedel–Crafts reaction**.`, mols: { e: 'CCC(=O)[Cl+][Al-](Cl)(Cl)Cl' } }],
      mols: { r: 'CC1=CC(C)=CC(C)=C1', e: ACYL },
      prompt: `Put ${M('*C(=O)C')} on this ring. Draw the three steps, starting with the chlorine that leaves.`,
      answer: {
        steps: [[{ from: 'e.O1:lp', to: 'e.C2-e.O1' }, { from: 'e.C2-e.Cl1', to: 'e.Cl1' }], [{ from: 'r.C2-r.C3', to: 'e.C2', via: 'r.C3' }, { from: 'e.C2-e.O1', to: 'e.O1' }], [{ from: 'e.Cl2:lp', to: 'r.C3h1' }, { from: 'r.C3-r.C3h1', to: 'r.C2-r.C3' }]],
        also: [[[{ from: 'e.C2-e.Cl1', to: 'e.Cl1' }], [{ from: 'r.C2-r.C3', to: 'e.C2', via: 'r.C3' }], [{ from: 'e.Cl2:lp', to: 'r.C3h1' }, { from: 'r.C3-r.C3h1', to: 'r.C2-r.C3' }]]]
      },
      misses: [
        { when: p => from(p, /^e\.C2-e\.O1$/) && to(p, /^e\.O1$/) && p.arrows.length < 2, msg: 'That pair can move, but it leaves chlorine where it is. In this step the bond to chlorine breaks.' },
        { when: { step: 0, from: 'r.C2-r.C3' }, msg: 'The ring attacks only after the chlorine has gone.' },
        { when: { step: 0, from: 'e.C1-e.C2' }, msg: `The bond between the two carbons stays. The chlorine is held by ${Cl3}, so that is the bond that breaks.` }
      ],
      hints: ['Look at which bond of the complex breaks first, and where its pair goes.', 'Compare the charge on the carbonyl carbon before and after chlorine leaves.', 'After that the steps are those of every substitution on an aromatic ring.'],
      reward: { text: 'Chlorine left with its pair, the ring attacked the carbon that lost it, and the ring then gave up a proton.' },
      slips: [{ payload: { arrows: [{ from: 'e.C2-e.O1', to: 'e.O1' }] } }, { payload: { arrows: [{ from: 'r.C2-r.C3', to: 'e.C2' }, { from: 'e.C2-e.O1', to: 'e.O1' }] } }]
    },
    {
      idea: 'eas', title: 'The Way Back', kind: 'arrows',
      lead: [{ text: 'Joining $\\ce{SO3}$ to an aromatic ring can run backward. In hot dilute acid a proton is the electrophile, and $\\ce{SO3}$ is what leaves the ring.', mols: { m: 'O=S(=O)=O' } }],
      mols: { r: 'CC1=CC=C(C=C1)S(=O)(=O)[O-]', h: '[OH3+]' },
      prompt: 'Hot dilute acid takes the sulfur group off this ring. Draw both steps.',
      answer: { steps: [[{ from: 'r.C4-r.C5', to: 'h.O1h1', via: 'r.C5' }, { from: 'h.O1-h.O1h1', to: 'h.O1' }], [{ from: 'r.O3:lp', to: 'r.S1-r.O3' }, { from: 'r.C5-r.S1', to: 'r.C4-r.C5' }]] },
      misses: [
        { when: p => from(p, /r\.O3:lp/) && to(p, /h\.O1h/), msg: 'That oxygen can hold the proton, but this does not free the ring. The proton has to end up on a carbon.' },
        { when: { step: 0, from: 'r.C2-r.C3' }, msg: 'That puts the proton on a carbon that keeps its hydrogen, or on the one that holds the chain. The sulfur is on another carbon.' },
        { when: { step: 1, from: 'r.C5-r.S1', to: 'r.S1' }, msg: 'Sulfur would keep the pair, and the ring would have a gap. The ring needs that pair back.' }
      ],
      hints: ['Look for the ring carbon that is joined to sulfur.', 'Compare this with a substitution in which a proton is what leaves.', 'The electrophile joins the same carbon that the old group leaves, and the old bond gives its pair to the ring.'],
      reward: { text: 'The proton joined the carbon that held sulfur. Then sulfur left without its pair, and the ring was aromatic again.' },
      slips: [{ payload: { arrows: [{ from: 'r.O3:lp', to: 'h.O1h1' }, { from: 'h.O1-h.O1h1', to: 'h.O1' }] } }, { payload: { arrows: [{ from: 'r.C2-r.C3', to: 'h.O1h1' }, { from: 'h.O1-h.O1h1', to: 'h.O1' }] } }, { step: 1, payload: { arrows: [{ from: 'r.C5-r.S1', to: 'r.S1' }] } }]
    },
    {
      idea: 'friedel', title: 'Once or Many Times', kind: 'rank', touch: ['molecule'], stack: true,
      lead: [
        { text: 'A carbon chain gives the ring a little electron density. A chloroalkane therefore makes a product that reacts faster than the molecule it came from, and more chains go on.', mols: { m: 'CCC1=CC=CC=C1' } },
        { text: 'A carbonyl draws electrons out of the ring. An acid chloride therefore makes a product that reacts more slowly than the molecule it came from, and only one group goes on.', mols: { m: 'CCC(=O)C1=CC=CC=C1' } }
      ],
      mols: { a: 'CC(=O)C1=CC=CC=C1', b: 'C1=CC=CC=C1', c: 'CC(C)C1=CC=CC=C1' },
      prompt: 'All three rings meet the same electrophile. Tap them in order, from the fastest reaction to the slowest.',
      answer: { sites: ['c.C1', 'b.C1', 'a.C1'] },
      misses: [
        { when: { first: 'a.C1' }, msg: 'The carbonyl on the first ring you tapped takes electron density out of the ring. An electrophile looks for the opposite.' },
        { when: { first: 'b.C1' }, msg: 'Benzene has no group to give it electrons. One of the other two rings has.' },
        { when: { first: 'c.C1' }, msg: 'The first one is right. Compare benzene with a ring whose group draws electrons away.' }
      ],
      hints: ['Look at the atom that joins each group to its ring.', 'Compare the color of the three rings on the charge map.', 'An electrophile is attracted to electrons, so the richest ring reacts first.'],
      reward: { text: 'The chain makes its ring richer in electrons than benzene, and the carbonyl makes its ring poorer.' },
      slips: [{ payload: { sites: ['b.C1', 'c.C1', 'a.C1'] } }, { payload: { sites: ['a.C1', 'b.C1', 'c.C1'] } }, { payload: { sites: ['c.C1', 'a.C1', 'b.C1'] } }]
    },
    {
      idea: 'friedel', title: 'The Chain Changes First', kind: 'arrows',
      mols: { r: 'C1=CC=CC=C1', x: 'CC(C)C[Cl+][Al-](Cl)(Cl)Cl' },
      prompt: 'As chlorine leaves, a hydride moves over so that the carbocation has three carbons round it. Draw all three steps.',
      answer: { steps: [[{ from: 'x.C2-x.C2h1', to: 'x.C4', via: 'x.C2h1' }, { from: 'x.C4-x.Cl1', to: 'x.Cl1' }], [{ from: 'r.C1-r.C2', to: 'x.C2', via: 'r.C1' }], [{ from: 'x.Cl2:lp', to: 'r.C1h1' }, { from: 'r.C1-r.C1h1', to: 'r.C1-r.C2' }]] },
      misses: [
        { when: p => p.arrows.length === 1 && to(p, /^x\.Cl1$/), msg: 'That alone would leave the charge on a carbon with only one carbon beside it. A hydride moves in the same step.' },
        { when: p => from(p, /^x\.C2-x\.C[13]$/), msg: `That moves a ${CH3} group. The carbocation would then have fewer carbons round it than if a hydride moved.` },
        { when: { step: 1, to: 'x.C4' }, msg: 'That carbon holds the hydride now and has four bonds. The charge is on its neighbor.' }
      ],
      hints: ['Look at the carbon next to the one that holds chlorine.', 'Compare how many carbons surround the charge before and after the hydride moves.', 'The ring attacks whichever carbon carries the charge at the end of the first step.'],
      reward: { text: 'The hydride moved with its pair, so the ring met a different carbon from the one that held chlorine. The chain on the product is branched.' },
      slips: [{ payload: { arrows: [{ from: 'x.C4-x.Cl1', to: 'x.Cl1' }] } }, { payload: { arrows: [{ from: 'x.C2-x.C1', to: 'x.C4' }, { from: 'x.C4-x.Cl1', to: 'x.Cl1' }] } }]
    },
    {
      idea: 'friedel', title: 'Keep the Chain Straight', kind: 'choice', view: 'drawing',
      lead: [{ text: 'Zinc in acid reduces a carbonyl beside an aromatic ring to $\\ce{CH2}$. The rest of the chain stays as it is.', mols: { m: 'CC(=O)C1=CC=CC=C1' }, view: 'drawing' }],
      mols: { t: 'CCCCC1=CC=CC=C1' },
      prompt: `This molecule is the target. Which chloride, with ${Cl3} and then zinc in acid if needed, makes it from benzene without side products?`,
      options: [{ id: 'chain', mols: { a: 'CCCCCl' } }, { id: 'short', mols: { a: 'CCC(=O)Cl' } }, { id: 'acyl', mols: { a: 'CCCC(=O)Cl' } }, { id: 'branch', mols: { a: 'CCC(C)Cl' } }],
      answer: { choice: 'acyl' },
      misses: [
        { when: { choice: 'chain' }, msg: 'A hydride would move as the chlorine leaves, and the chain on the ring would be branched.' },
        { when: { choice: 'short' }, msg: 'This one keeps its chain, but count the carbons.' },
        { when: { choice: 'branch' }, msg: 'This would join the ring at the second carbon of the chain.' }
      ],
      hints: ['Count the carbons in the chain of the target.', 'Compare which electrophiles keep their charge where the chlorine was.', 'A carbonyl holds the charge in place, and it can be reduced afterward.'],
      reward: { text: 'The charge stays on the carbonyl carbon because oxygen shares it, so nothing moves. Zinc in acid then turns the carbonyl into $\\ce{CH2}$.' },
      slips: [{ payload: { choice: 'chain' } }, { payload: { choice: 'short' } }, { payload: { choice: 'branch' } }]
    }
  ]
};
