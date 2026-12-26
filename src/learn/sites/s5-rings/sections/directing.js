/**
 * Section 4, Directing Groups. Rates of nitration beside benzene (1): with CH3 25, with Cl 0.033 (OpenStax Organic Chemistry 16.4). Where the
 * groups of a two-group ring disagree, the stronger donor decides (16.5). Zinc in acid also reduces a nitro group to an amine. A sulfonic acid
 * group holds the para place and comes off again in hot dilute acid (Clayden, ch. 21).
 */
const M = s => `$\\smiles{${s}}$`; const CH3 = '$\\ce{CH3}$'; const NO2 = '$\\ce{NO2}$'; const only = (p, ids) => p.sites.some(s => ids.includes(s)); const rel = v => `$${v}$ times`;
const notCarbon = p => p.sites.some(s => !/\.C\d+$/.test(s));

export default {
  id: 'directing',
  stages: [
    {
      idea: 'donors', title: 'Where Is It Fastest?', kind: 'pick', touch: ['atom'], view: 'drawing',
      lead: [
        { text: 'Places on a ring are named from a group it already has. Next to the group is **ortho**, two away is **meta**, and straight across is **para**.', mols: { m: 'ClC1=CC=CC=C1' }, view: 'drawing', mark: { 'm.C2': 'ortho', 'm.C6': 'ortho', 'm.C3': 'meta', 'm.C5': 'meta', 'm.C4': 'para' } },
        { text: 'After attack at ortho or para, one drawing puts the charge on the carbon that holds the group. An atom with a lone pair can then share it, which lowers the energy. After attack at meta it cannot.', mols: { m: 'O[C+]1C=CC(Br)C=C1' }, view: 'drawing', play: [[{ from: 'm.O1:lp', to: 'm.O1-m.C1' }]] }
      ],
      mols: { a: 'COC1=CC=CC=C1' },
      prompt: 'Mark every carbon where an electrophile attacks this ring fastest.',
      answer: { sites: ['a.C3', 'a.C5', 'a.C7'] },
      misses: [
        { when: p => only(p, ['a.C4', 'a.C6']), msg: 'After attack at one of those, the charge never reaches the carbon that holds oxygen, so its lone pair cannot help.' },
        { when: p => only(p, ['a.C2']), msg: 'One of those already holds oxygen and has no hydrogen to lose.' },
        { when: p => only(p, ['a.C1']) || notCarbon(p), msg: 'One of those is not on the ring.' }
      ],
      hints: ['Look at the lone pairs on the atom next to the ring.', 'Compare where the charge can go after attack at each place on the ring.', 'The charge sits on every second carbon, counted from the one that was attacked.'],
      reward: { text: 'After attack at ortho or para, oxygen shares its lone pair with the carbon that carries the charge. This group directs ortho and para, and the whole ring reacts faster than benzene.' },
      slips: [{ payload: { sites: ['a.C4', 'a.C6'] } }, { payload: { sites: ['a.C3', 'a.C7'] } }, { payload: { sites: ['a.C2', 'a.C3', 'a.C7'] } }]
    },
    {
      idea: 'donors', title: 'Out of Reach', kind: 'pick', touch: ['molecule'], one: true, stack: true, view: 'drawing',
      mols: { a: 'CC1=CC=C[CH+]C1Br', b: 'CC1=CC(Br)[CH+]C=C1', c: 'CC1=C[CH+]C(Br)C=C1' },
      prompt: `Bromine attacked this ring at three different places. In which ion can the charge never reach the carbon that holds ${CH3}?`,
      answer: { sites: ['b.C1'] },
      misses: [
        { when: { site: 'a.C1' }, msg: `In that ion bromine is ortho to ${CH3}. Move the two double bonds one after the other and follow the charge.` },
        { when: { site: 'c.C1' }, msg: `In that ion bromine is para to ${CH3}. Move the double bond beside the charge and see where the charge goes.` }
      ],
      hints: ['Look at the double bond beside the charge in each ion.', 'Compare the three carbons that share the charge in each ion.', 'Each time a double bond moves, the charge jumps two carbons along the ring.'],
      reward: { text: `This is attack at meta. At ortho and para, ${CH3} gives electrons to the carbon beside it that carries part of the charge, so a carbon chain directs there.` },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'donors', title: 'Three Rates', kind: 'rank', touch: ['molecule'], stack: true, view: 'drawing',
      lead: [{ text: 'A halogen does two things. It draws electrons through its bond, which slows attack at every place. Its lone pair still helps at ortho and para, so it directs there all the same.', mols: { m: 'BrC1=CC=CC=C1' }, view: 'drawing' }],
      mols: { a: 'ClC1=CC=CC=C1', b: 'C1=CC=CC=C1', c: 'CC1=CC=CC=C1' }, tagsAfter: { a: rel('0.033'), b: rel('1'), c: rel('25') },
      prompt: 'Each ring meets the same electrophile. Tap them in order, from the fastest reaction to the slowest.',
      answer: { sites: ['c.C1', 'b.C1', 'a.Cl1'] },
      misses: [
        { when: { first: 'a.Cl1' }, msg: 'Chlorine does have lone pairs, but it draws more electron density out of the ring than it gives.' },
        { when: { first: 'b.C1' }, msg: 'Benzene has no group that gives it electrons. One of the others has.' },
        { when: { first: 'c.C1' }, msg: 'The first one is right. Think about what a halogen does to a ring as a whole.' }
      ],
      hints: ['Look at the atom that joins each ring.', 'Compare which group adds electron density to a ring and which takes it away.', 'Where a group directs and how fast its ring reacts are two different questions.'],
      reward: { text: `The numbers compare each rate with benzene. ${CH3} makes the ring react faster and chlorine makes it react more slowly, though both direct ortho and para.` },
      slips: [{ payload: { sites: ['a.Cl1', 'c.C1', 'b.C1'] } }, { payload: { sites: ['b.C1', 'c.C1', 'a.Cl1'] } }, { payload: { sites: ['c.C1', 'a.Cl1', 'b.C1'] } }]
    },
    {
      idea: 'pullers', title: 'The Least Slowed', kind: 'pick', touch: ['atom'], view: 'drawing',
      lead: [{ text: 'Some groups draw electrons out of the ring. After attack at ortho or para, one drawing puts the charge right beside such a group, which raises the energy. Attack at meta avoids this.', mols: { m: 'COC(=O)C1=CC=CC=C1' }, view: 'drawing' }],
      mols: { a: 'O=[N+]([O-])C1=CC=CC=C1' },
      prompt: 'Attack on this ring is slow everywhere. Mark every carbon where it is slowed least.',
      answer: { sites: ['a.C3', 'a.C5'] },
      misses: [
        { when: p => only(p, ['a.C2', 'a.C4', 'a.C6']), msg: 'After attack at one of those, the charge can reach the carbon beside nitrogen, which is positive already.' },
        { when: p => only(p, ['a.C1']), msg: 'One of those already holds nitrogen and has no hydrogen to lose.' },
        { when: notCarbon, msg: 'One of those is not on the ring.' }
      ],
      hints: ['Look at the charge on the atom next to the ring.', 'Compare where the charge can go after attack at ortho, meta and para.', 'The best place is one from which the charge never reaches the carbon beside nitrogen.'],
      reward: { text: 'After attack at meta, the charge stays off the carbon beside nitrogen. A group that draws electrons away slows the whole ring and directs meta.' },
      slips: [{ payload: { sites: ['a.C2', 'a.C6'] } }, { payload: { sites: ['a.C3', 'a.C4'] } }]
    },
    {
      idea: 'pullers', title: 'Follow the Charge', kind: 'arrows', view: 'drawing',
      mols: { a: 'CC(=O)C1=CC=C[CH+]C1Br' },
      prompt: 'Draw all the arrows that bring the charge to the carbon beside the carbonyl.',
      answer: { steps: [[{ from: 'a.C5-a.C6', to: 'a.C6-a.C7' }, { from: 'a.C3-a.C4', to: 'a.C4-a.C5' }]] },
      misses: [
        { when: p => p.arrows.some(a => /a\.Br1/.test(a.from + a.to)), msg: 'Bromine is joined to a carbon with four single bonds, so it takes no part in this resonance.' },
        { when: p => p.arrows.some(a => /a\.O1/.test(a.from + a.to)), msg: 'The carbonyl keeps its electrons here. The pi electrons of the ring are the ones that move.' }
      ],
      hints: ['Start with the double bond beside the charge.', 'After the first arrow, compare which carbon is short of electrons now with where the question needs the charge.', 'Each double bond moves one place toward the carbon that is short of electrons.'],
      reward: { text: 'The charge now sits next to the carbonyl carbon, which is electron-poor too. This is why attack at ortho costs more energy than attack at meta.' },
      slips: [{ payload: { arrows: [{ from: 'a.C5-a.C6', to: 'a.C6-a.C7' }] } }, { payload: { arrows: [{ from: 'a.C2-a.O1', to: 'a.O1' }] } }]
    },
    {
      idea: 'pullers', title: 'One Group, Two Rings', kind: 'pick', touch: ['atom'], view: 'drawing',
      mols: { a: 'O=C(OC1=CC=CC=C1)C2=CC=CC=C2' },
      prompt: 'An electrophile attacks this molecule once. Mark every carbon where attack is fastest.',
      answer: { sites: ['a.C3', 'a.C5', 'a.C7'] },
      misses: [
        { when: p => only(p, ['a.C9', 'a.C10', 'a.C11', 'a.C12', 'a.C13']), msg: 'One of those is on the ring joined to the carbonyl carbon, which draws electrons out of it.' },
        { when: p => only(p, ['a.C4', 'a.C6']), msg: 'That is the right ring, but the charge cannot reach the carbon beside oxygen after attack at one of those.' },
        { when: p => only(p, ['a.C1', 'a.C2', 'a.C8']) || notCarbon(p), msg: 'One of those has no hydrogen to replace.' }
      ],
      hints: ['Look at which atom of the ester each ring is joined to.', 'Compare what a lone pair beside a ring does with what a carbonyl carbon does.', 'Choose the ring that is given electrons, then the places its group directs to.'],
      reward: { text: 'Oxygen shares a lone pair with its ring, so that ring is richer. The carbonyl carbon draws electrons out of the other. Attack goes ortho and para to oxygen.' },
      slips: [{ payload: { sites: ['a.C10', 'a.C12'] } }, { payload: { sites: ['a.C4', 'a.C6'] } }, { payload: { sites: ['a.C5'] } }]
    },
    {
      idea: 'order', title: 'Two Groups That Agree', kind: 'pick', touch: ['atom'], view: 'drawing',
      lead: [{ text: 'With two groups on a ring, find where each one directs. If both point to the same carbon, the next group goes there.', mols: { m: 'CC1=CC(C)=CC=C1' }, view: 'drawing', mark: ['m.C3'] }],
      mols: { a: 'CC1=CC=C(C=C1)[N+](=O)[O-]' },
      prompt: 'Mark every carbon where the next electrophile goes on this ring.',
      answer: { sites: ['a.C3', 'a.C7'] },
      misses: [
        { when: p => only(p, ['a.C4', 'a.C6']), msg: `One of those is ortho to ${NO2}, and attack there puts the charge beside the positive nitrogen.` },
        { when: p => only(p, ['a.C2', 'a.C5']), msg: 'One of those already holds a group.' },
        { when: p => only(p, ['a.C1']) || notCarbon(p), msg: 'One of those is not on the ring.' }
      ],
      hints: [`Look at where ${CH3} directs, then at where ${NO2} directs.`, 'Compare the two lists of places.', `${CH3} directs ortho and para, and its para place is taken.`],
      reward: { text: `These two carbons are ortho to ${CH3} and meta to ${NO2}, so both groups direct there.` },
      slips: [{ payload: { sites: ['a.C4', 'a.C6'] } }, { payload: { sites: ['a.C3', 'a.C5'] } }]
    },
    {
      idea: 'order', title: 'Two Groups That Disagree', kind: 'pick', touch: ['atom'], view: 'drawing',
      lead: [{ text: 'If two groups point to different carbons, the one that gives electrons more strongly decides. A lone pair beside the ring comes first, then a carbon chain, then a halogen, and last a group that draws electrons away.', mols: { m: 'NC1=CC=C(Cl)C=C1' }, view: 'drawing', mark: ['m.C2', 'm.C6'] }],
      mols: { a: 'COC1=CC=C(C)C=C1' },
      prompt: 'Mark every carbon where the next electrophile goes on this ring.',
      answer: { sites: ['a.C3', 'a.C8'] },
      misses: [
        { when: p => only(p, ['a.C4', 'a.C7']), msg: `One of those is ortho to ${CH3}. Another group on this ring gives electrons more strongly.` },
        { when: p => only(p, ['a.C2', 'a.C5']), msg: 'One of those already holds a group.' },
        { when: p => only(p, ['a.C1', 'a.C6']) || notCarbon(p), msg: 'One of those is not on the ring.' }
      ],
      hints: ['Look at what each group offers the ring.', 'Compare a lone pair next to the ring with a carbon chain.', 'Follow only the stronger group, and leave out any place that is already taken.'],
      reward: { text: `Oxygen has a lone pair to share and ${CH3} does not, so oxygen decides. Its para place is taken, which leaves the two ortho places.` },
      slips: [{ payload: { sites: ['a.C4', 'a.C7'] } }, { payload: { sites: ['a.C3', 'a.C5'] } }]
    },
    {
      idea: 'friedel', title: 'A Route of Three', kind: 'rank', touch: ['molecule'], stack: 2, view: 'drawing',
      lead: [{ text: `Zinc in acid does two jobs. It turns a carbonyl beside the ring into $\\ce{CH2}$, and it turns ${NO2} into $\\ce{NH2}$.`, mols: { m: 'CC(=O)C1=CC=C(C=C1)[N+](=O)[O-]' }, view: 'drawing' }],
      mols: { a: 'CCCC1=CC(N)=CC=C1', b: 'CCCC1=CC=CC=C1', c: 'CCC(=O)C1=CC=CC=C1', d: 'CCC(=O)C1=CC(=CC=C1)[N+](=O)[O-]' },
      prompt: `Make ${M('CCCC1=CC(N)=CC=C1')} from benzene. Three of these molecules are made on the way, the target last. Tap them in order.`,
      answer: { sites: ['c.C1', 'd.C1', 'a.C1'] },
      misses: [
        { when: p => p.sites.includes('b.C1'), msg: 'One of those holds a plain chain, which directs the next group ortho and para. The target has its groups meta.' },
        { when: { first: 'd.C1' }, msg: `The first one you tapped has two groups already. ${NO2} first would also draw so much from the ring that no Friedel–Crafts reaction follows.` },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped is the target.' },
        { when: () => true, msg: 'The first one is right. See which step has to come before the zinc takes the carbonyl away.' }
      ],
      hints: ['Look at how the two groups of the target stand to each other.', 'Compare where a carbonyl directs with where a plain chain directs.', 'The group that directs meta has to be on the ring when the nitrogen goes on.'],
      reward: { text: 'The carbonyl kept the chain straight and sent nitrogen to meta. Zinc in acid then changed both groups in one step.' },
      slips: [{ payload: { sites: ['b.C1', 'd.C1', 'a.C1'] } }, { payload: { sites: ['d.C1', 'c.C1', 'a.C1'] } }, { payload: { sites: ['c.C1', 'a.C1', 'd.C1'] } }]
    },
    {
      idea: 'order', title: 'Keep a Place Free', kind: 'rank', touch: ['molecule'], stack: 2, view: 'drawing',
      mols: { a: 'CC1=CC=CC=C1Br', b: 'CC1=CC=C(Br)C=C1', c: 'CC1=CC=C(C=C1Br)S(=O)(=O)O', d: 'CC1=CC=C(C=C1)S(=O)(=O)O' },
      prompt: `Start from ${M('CC1=CC=CC=C1')} and put bromine only at ortho. Tap the three molecules made on the way, the target last.`,
      answer: { sites: ['d.C1', 'c.C1', 'a.C1'] },
      misses: [
        { when: p => p.sites.includes('b.C1'), msg: 'One of those has bromine at para, and nothing moves it from there.' },
        { when: { first: 'a.C1' }, msg: 'Bromine straight away gives a mixture of ortho and para. Something has to be done about para first.' },
        { when: { first: 'c.C1' }, msg: 'The first one you tapped has two new groups. Each step puts on or takes off one.' },
        { when: () => true, msg: 'The first one is right. Bromine has to go on while the para place is still taken.' }
      ],
      hints: ['Look at which place besides ortho bromine would go to.', 'Compare which of the two groups can be taken off again.', 'A group that comes off in hot dilute acid can hold a place for a while.'],
      reward: { text: 'The sulfur group took the para place, so bromine could go only ortho. Hot dilute acid then took the sulfur group off.' },
      slips: [{ payload: { sites: ['a.C1', 'c.C1', 'd.C1'] } }, { payload: { sites: ['d.C1', 'b.C1', 'a.C1'] } }, { payload: { sites: ['d.C1', 'a.C1', 'c.C1'] } }]
    }
  ]
};
