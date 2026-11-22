const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'my-chance.html'), 'utf8');
const script = html.match(/<script>\s*([\s\S]*?)\s*<\/script>/)[1];
const createApp = vm.runInNewContext(`${script}; myChance`);

function formation(filiere, mention, bac, admis = 20) {
    return {
        filiere, filiere_groupe: '', etab: 'Lycée', admis, threshold_size: 10,
        mentions: { sans: 0, ab: mention, b: 0, tb: 0, tb_fel: 0 },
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

test('sums mention shares through the selected mention and rejects incomplete distributions', () => {
    const app = createApp();
    const item = {
        admis: 20,
        threshold_size: 10,
        mentions: { sans: 40, ab: 30, b: 20, tb: 8, tb_fel: 2 },
    };
    assert.equal(app.mentionsAtOrBelow(item, 'ab'), 70);
    assert.equal(app.mentionsAtOrBelow(item, 'b'), 90);
    assert.equal(app.mentionsAtOrBelow(item, 'unknown'), null);
    assert.equal(app.mentionsAtOrBelow({ ...item, admis: 9 }, 'ab'), null);
    assert.equal(app.mentionsAtOrBelow({ ...item, mentions: { ...item.mentions, sans: null } }, 'ab'), null);
    assert.equal(
        app.mentionsAtOrBelow({ ...item, mentions: { ...item.mentions, tb_fel: 3 } }, 'tb_fel'),
        100,
    );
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
