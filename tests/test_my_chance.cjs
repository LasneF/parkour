const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'my-chance.html'), 'utf8');
const detailsScript = fs.readFileSync(path.join(__dirname, '..', 'formation-details.js'), 'utf8');
const script = html.match(/<script>\s*([\s\S]*?)\s*<\/script>/)[1];
const createApp = vm.runInNewContext(`${detailsScript}\n${script}; myChance`);

function formation(filiere, mention, bac, admis = 20) {
    const atOrBelow = mention == null ? null : Math.round(mention * 10);
    return {
        filiere, filiere_groupe: '', etab: 'Lycée', admis, threshold_size: 10,
        mentions: { sans: 0, ab: mention, b: 0, tb: 0, tb_fel: 0 },
        mention_counts: { sans: 0, ab: atOrBelow, b: 0, tb: atOrBelow == null ? null : 1000 - atOrBelow, tb_fel: 0 },
        bacs: { pro: bac }, taux_acces: 0,
    };
}

test('matches any interest without accents and orders complete indicators first', () => {
    const app = createApp();
    app.bac = 'pro';
    app.mention = 'ab';
    app.interests = ['sante', 'informatique'];
    app.formations = [
        formation('Santé faible', 10, 10),
        formation('Informatique forte', 60, 80),
        formation('Santé inconnue', null, 100),
        formation('Droit', 100, 100),
        formation('Santé petit effectif', 100, 100, 9),
        formation('Informatique zéro', 0, 0),
    ];
    app.findFormations();
    assert.deepEqual(Array.from(app.results, item => item.filiere), [
        'Informatique forte', 'Santé faible', 'Informatique zéro',
        'Santé inconnue', 'Santé petit effectif',
    ]);
    assert.equal(app.indicator(app.formations[5], 'bac', 'pro'), 0);
    assert.equal(app.indicator(app.formations[4], 'bac', 'pro'), null);
    assert.equal(app.accessRate(app.formations[5]), 0);
});

test('calculates shares from known-mention counts and rejects incomplete distributions', () => {
    const app = createApp();
    const item = {
        admis: 20,
        threshold_size: 10,
        mention_counts: { sans: 40, ab: 30, b: 20, tb: 8, tb_fel: 2 },
    };
    assert.equal(app.mentionsAtOrBelow(item, 'ab'), 70);
    assert.equal(app.mentionsAtOrBelow(item, 'b'), 90);
    assert.equal(app.mentionsAtOrBelow(item, 'unknown'), null);
    assert.equal(app.mentionsAtOrBelow({ ...item, admis: 9 }, 'ab'), null);
    assert.equal(app.mentionsAtOrBelow({ ...item, mention_counts: { ...item.mention_counts, sans: null } }, 'ab'), null);
    assert.equal(app.mentionsAtOrBelow({ ...item, mention_counts: { sans: 0, ab: 0, b: 0, tb: 0, tb_fel: 0 } }, 'tb_fel'), null);
});

test('with Bien, the filter uses an inclusive minimum and zero selects only strictly higher mentions', () => {
    const app = createApp();
    app.bac = 'pro';
    app.mention = 'b';
    app.interests = ['Santé'];
    app.formations = [
        { ...formation('Santé A', 0, 20), mentions: { sans: 40, ab: 40, b: 19, tb: 0, tb_fel: 0 },
            mention_counts: { sans: 4, ab: 4, b: 2, tb: 0, tb_fel: 0 } },
        { ...formation('Santé B', 0, 20), mentions: { sans: 100, ab: 0, b: 0, tb: 0, tb_fel: 0 },
            mention_counts: { sans: 250, ab: 0, b: 0, tb: 0, tb_fel: 1 } },
        { ...formation('Santé C', 0, 20), mention_counts: { sans: 0, ab: 1, b: 1, tb: 12, tb_fel: 6 } },
    ];
    const names = () => Array.from(app.filteredResults, item => item.filiere).sort();
    app.findFormations();
    app.targetMentionShare = 100;
    assert.deepEqual(names(), ['Santé A']);
    app.targetMentionShare = 10;
    assert.deepEqual(names(), ['Santé A', 'Santé B', 'Santé C']);
    app.targetMentionShare = 0;
    assert.deepEqual(names(), []);
});

test('includes every share at or above the target without rounding and excludes missing data', () => {
    const app = createApp();
    app.bac = 'pro';
    app.mention = 'ab';
    app.interests = ['Santé'];
    app.formations = [
        formation('Santé A', 89.6, 80),
        formation('Santé B', 90.4, 20),
        formation('Santé C', 10, 20),
        formation('Santé D', 100, 20),
        formation('Santé E', 99.8, 20),
        formation('Santé F', 0, 20),
        formation('Santé G', null, 20),
        formation('Santé H', 90, 20, 9),
        formation('Santé I', 94, 20),
        formation('Santé J', 93.9, 20),
    ];
    const names = () => Array.from(app.filteredResults, item => item.filiere).sort();
    app.findFormations();
    assert.deepEqual(names(), ['Santé B', 'Santé D', 'Santé E', 'Santé I', 'Santé J']);
    app.targetMentionShare = 10;
    assert.deepEqual(names(), ['Santé A', 'Santé B', 'Santé C', 'Santé D', 'Santé E', 'Santé I', 'Santé J']);
    app.targetMentionShare = 94;
    assert.deepEqual(names(), ['Santé D', 'Santé E', 'Santé I']);
    app.targetMentionShare = 100;
    assert.deepEqual(names(), ['Santé D']);
    app.targetMentionShare = 0;
    assert.deepEqual(names(), ['Santé F']);
    app.filterByMentionShare = false;
    assert.equal(names().length, 10);
});

test('counts formations with historical admits of the selected bac and those matching the level filter', () => {
    const app = createApp();
    app.bac = 'pro';
    app.mention = 'ab';
    app.interests = ['Santé'];
    app.formations = [
        formation('Santé A', 60, 25),
        formation('Santé B', 100, 0),
        formation('Santé C', 100, 40),
        formation('Santé D', null, 20),
        formation('Santé E', 90, null),
    ];
    app.findFormations();
    assert.equal(app.bacFormationCount, 3);
    assert.equal(app.bacLevelFormationCount, 1);
    app.filterByMentionShare = false;
    assert.equal(app.bacLevelFormationCount, 3);
});

test('formats candidate and admitted counts including zero', () => {
    const app = createApp();
    assert.equal(app.formatCount(0), '0');
    assert.equal(app.formatCount(1200), (1200).toLocaleString('fr-FR'));
    assert.equal(app.formatCount(null), 'N/D');
});

test('shows the Explorer rank and distinguishes small cohorts from missing ranks', () => {
    const app = createApp();
    assert.equal(app.formatRank({ rang_mentions: 42, admis: 20, threshold_size: 10 }), '#42');
    assert.equal(app.formatRank({ rang_mentions: null, admis: 9, threshold_size: 10 }), 'NA');
    assert.equal(app.formatRank({ rang_mentions: null, admis: 10, threshold_size: 10 }), 'N/D');
});

test('sorts current results by rank or access rate and leaves unavailable values last', () => {
    const app = createApp();
    app.bac = 'pro';
    app.mention = 'ab';
    app.interests = ['Santé'];
    app.formations = [
        { ...formation('Santé A', 90, 90), rang_mentions: 20, taux_acces: 91 },
        { ...formation('Santé B', 40, 40), rang_mentions: 2, taux_acces: 0 },
        { ...formation('Santé C', 60, 60), rang_mentions: null, taux_acces: 100 },
        { ...formation('Santé D', 100, 100, 9), rang_mentions: null, taux_acces: 100 },
    ];
    const names = () => Array.from(app.results, item => item.filiere);
    app.findFormations();
    const profile = names();
    app.sortResults('rank');
    assert.deepEqual(names(), ['Santé B', 'Santé A', 'Santé C', 'Santé D']);
    app.sortResults('access');
    assert.deepEqual(names(), ['Santé C', 'Santé A', 'Santé B', 'Santé D']);
    app.sortResults('profile');
    assert.deepEqual(names(), profile);
});

test('maps the engineering interest to engineering and scientific preparatory courses', () => {
    const app = createApp();
    app.bac = 'pro';
    app.mention = 'ab';
    app.interests = ['Ingénieur'];
    app.formations = [
        ...['MPSI', 'MPCI', 'MP2I', 'PCSI', 'PTSI', 'TSI', 'PSI', 'MPI', 'BCPST', 'ATS',
        'CPGE scientifique', 'CUPGE scientifique', "Formation d'ingénieur", 'Arts',
        'Formation de candidats', 'Formation de pompiers'].map(name =>
            formation(name, 50, 50)),
    ];
    app.findFormations();
    assert.deepEqual(
        Array.from(app.results, item => item.filiere).sort(),
        ['ATS', 'BCPST', 'CPGE scientifique', 'CUPGE scientifique', "Formation d'ingénieur",
            'MPCI', 'MPSI', 'MP2I', 'MPI', 'PCSI', 'PSI', 'PTSI', 'TSI'].sort(),
    );
});

test('validates interests and deduplicates custom keywords', () => {
    const app = createApp();
    app.findFormations();
    assert.equal(app.searched, false);
    assert.ok(app.formError);
    app.interestInput = 'santé';
    app.addInterest();
    assert.equal(app.hasInterest('Santé'), true);
    app.interestInput = 'SANTE';
    app.addInterest();
    assert.equal(app.interests.length, 1);
    app.toggleInterest('Santé');
    app.interestInput = '---';
    app.findFormations();
    assert.equal(app.searched, false);
    assert.ok(app.formError);
});

test('looks up a custom keyword even when it matches an inherited property name', () => {
    const app = createApp();
    app.interestInput = 'constructor';
    app.formations = [formation('Atelier constructor', 20, 20), formation('Santé', 30, 30)];
    app.findFormations();
    assert.deepEqual(Array.from(app.results, item => item.filiere), ['Atelier constructor']);
});
