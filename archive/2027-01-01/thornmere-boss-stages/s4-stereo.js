/** A phase of the boss of s4-stereo, taken out on 2027-01-01: the site grew by two sections, and a case from one of them took its place. Not read by the game. */
export default [
    {
      idea: 'proton', title: 'Two Double Bonds, One Proton', kind: 'pick', touch: ['atom'], one: true, view: D, cloud: false,
      mols: { a: 'C=CCCC=C(C)C' }, after: { mols: { a: 'C=CCCCC(C)(C)Br' }, view: D },
      prompt: 'One hydrogen bromide adds to this molecule. Which carbon takes the proton?',
      answer: { sites: ['a.C5'] },
      misses: [
        { when: has(['a.C1']), msg: 'That leaves a charge with two carbons beside it. The other double bond can leave one with three.' },
        { when: has(['a.C6']), msg: 'That is where the charge can lie at its lowest energy. The proton joins the other end of that double bond.' },
        { when: has(['a.C2']), msg: 'That would leave the charge on an end carbon, with one carbon beside it.' },
        { when: has(['a.C3', 'a.C4', 'a.C7', 'a.C8']), msg: 'That carbon is in no double bond, so it has no pi pair to give.' }
      ],
      hints: ['Work out the four carbocations that a proton could leave.', 'Compare how many carbons stand beside the charge in each.', 'The best of them forms fastest, and the proton sits next to its charge.'],
      reward: { text: 'The proton joined here because that leaves a charge with three carbons beside it, the most any of the four could have.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C6'] } }]
    }
];
