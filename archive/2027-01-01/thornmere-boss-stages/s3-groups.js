/** A phase of the boss of s3-groups, taken out on 2027-01-01: the site grew by two sections, and a case from one of them took its place. Not read by the game. */
export default [
    {
      idea: 'protect', title: 'What Needs a Cover?', kind: 'pick', touch: ['atom'], one: true, view: D, cloud: false,
      mols: { a: 'COC(=O)CCCCC(CO)COCC=C' },
      prompt: '$\\ce{CH3MgBr}$ should react with the ester of this molecule and nothing else. Which oxygen has to be covered first?',
      answer: { sites: ['a.O3'] },
      misses: [
        { when: { site: 'a.O4' }, msg: 'That oxygen is joined to two carbons. It has no proton to give and no double bond to open.' },
        { when: p => ['a.O1', 'a.O2'].includes(p.sites[0]), msg: 'That oxygen is part of the ester, the group that has to react. Covered, it would be left alone.' },
        { when: p => /^a\.C/.test(p.sites[0]), msg: 'That is a carbon. The question asks for an oxygen.' }
      ],
      hints: ['Look at every group in the molecule besides the ester.', 'Compare what a Grignard reagent does with each: it adds to carbonyls, and it is a strong base.', 'The group with a proton that is easily taken would use the reagent up.'],
      reward: { text: 'The $\\ce{OH}$ would transfer its proton to the Grignard reagent and use it up. The ether and the alkene do not react with it, so they need no protecting group.' },
      slips: [{ payload: { sites: ['a.O4'] } }, { payload: { sites: ['a.O2'] } }, { payload: { sites: ['a.C12'] } }]
    }
];
