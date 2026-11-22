function formationDetails() {
    return {
        selectedItem: null,
        mentionShareExplanation: '',
        comparisonSearch: '',
        comparisonItem: null,

        formatScore(score) {
            return score == null ? 'N/D' : score.toLocaleString('fr-FR') + ' / 100';
        },

        formatFormationScore(item) {
            if (item.admis != null && item.admis < item.threshold_size) return 'NA';
            return this.formatScore(item.score_mentions);
        },

        formatRank(item) {
            if (item.rang_mentions != null) return '#' + item.rang_mentions;
            return item.admis != null && item.admis < item.threshold_size ? 'NA' : 'N/D';
        },

        accessRateValue(item) {
            if (item.admis == null || item.admis < item.threshold_size) return null;
            return item.taux_acces;
        },

        formatAccessRate(item) {
            if (item.admis != null && item.admis < item.threshold_size) return 'NA';
            return this.formatPercentage(this.accessRateValue(item));
        },

        formatPercentage(value) {
            return value == null ? 'N/D' : value.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' %';
        },

        parkRatioValue(item) {
            if (item.voeux == null || item.cap == null || item.voeux < item.threshold_size || item.cap < item.threshold_size) return null;
            return item.voeux / item.cap;
        },

        formatParkRatio(item) {
            if (item.voeux == null || item.cap == null) return 'N/D';
            const value = this.parkRatioValue(item);
            return value == null ? 'NA' : value.toLocaleString('fr-FR', { maximumFractionDigits: 2 });
        },

        comparisonMatches() {
            const normalize = value => value.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu, '').replace(/[-\u2010-\u2015]+/g, ' ');
            const query = normalize(this.comparisonSearch).trim();
            if (!query || !this.selectedItem) return [];

            const terms = query.split(/\s+/);
            const matches = [];
            for (const item of this.formations) {
                if (item.row_id === this.selectedItem.row_id) continue;
                const label = normalize([item.etab, item.ville, item.filiere, item.filiere_groupe].join(' '));
                if (terms.every(term => label.includes(term))) matches.push(item);
                if (matches.length === 8) break;
            }
            return matches;
        },

        openModal(item) {
            this.selectedItem = item;
            this.comparisonSearch = '';
            this.comparisonItem = null;
            this.$nextTick(() => {
                this.$refs.detailsDialog.showModal();
                this.renderChart();
            });
        },

        onDetailsClosed() {
            if (typeof Chart !== 'undefined') Chart.getChart(this.$refs.mentionChart)?.destroy();
            this.selectedItem = null;
            this.comparisonItem = null;
        },

        selectComparison(item) {
            const removeButton = this.$refs.removeComparison;
            this.comparisonItem = item;
            this.renderChart();
            this.comparisonSearch = '';
            this.$nextTick(() => removeButton.focus());
        },

        clearComparison() {
            this.comparisonItem = null;
            this.renderChart();
            this.$nextTick(() => this.$refs.comparisonSearch.focus());
        },

        renderChart() {
            const canvasEl = this.$refs.mentionChart;
            if (typeof Chart === 'undefined' || !canvasEl || !this.$refs.detailsDialog.open || !this.selectedItem) return;
            Chart.getChart(canvasEl)?.destroy();

            const labels = ['Sans mention', 'Assez Bien', 'Bien', 'Très Bien', 'Très Bien + Félicitations'];
            const colors = ['#94a3b8', '#93c5fd', '#60a5fa', '#3b82f6', '#4f46e5'];
            const datasetFor = (item, color) => ({
                label: `${item.etab} (${this.formatFormationScore(item)})`,
                data: ['sans', 'ab', 'b', 'tb', 'tb_fel'].map(key =>
                    item.score_mentions === null ? null : item.mentions[key]
                ),
                backgroundColor: color,
                borderRadius: 6
            });
            const datasets = [
                datasetFor(
                    this.selectedItem,
                    this.comparisonItem ? '#4f46e5' : colors
                )
            ];
            if (this.comparisonItem) {
                datasets.push(datasetFor(this.comparisonItem, '#0ea5e9'));
            }

            new Chart(canvasEl, {
                type: 'bar',
                data: { labels: labels, datasets },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    plugins: {
                        legend: { display: Boolean(this.comparisonItem), position: 'bottom' },
                        tooltip: { callbacks: { label: item => `${item.dataset.label} : ${item.formattedValue} %` } }
                    },
                    scales: { y: { beginAtZero: true, ticks: { callback: v => v + '%' } } }
                }
            });
        },
    };
}

if (typeof document !== 'undefined') {
    document.getElementById('formation-details').outerHTML = `
<dialog x-ref="detailsDialog" aria-labelledby="detailsTitle" class="m-auto w-[calc(100%-2rem)] max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-100 bg-white text-slate-800 shadow-xl backdrop:bg-slate-900/50 backdrop:backdrop-blur-sm" @click.self="$el.close()" @keydown.escape.prevent.stop="$el.close()" @close="onDetailsClosed()">
    <div class="p-4 sm:p-6">
        <template x-if="selectedItem">
            <div>
                <div class="flex justify-between items-start mb-6">
                    <div>
                        <h2 id="detailsTitle" class="text-xl font-bold text-slate-900" x-text="selectedItem.etab"></h2>
                        <p class="text-sm text-indigo-600 font-medium" x-text="selectedItem.filiere"></p>
                        <p class="text-xs text-slate-500" x-text="selectedItem.ville + (selectedItem.acad ? ' (' + selectedItem.acad + ')' : '')"></p>
                        <p class="mt-2 text-xs text-slate-500" x-text="'Session des données : ' + (selectedItem.session || 'N/D')"></p>
                        <template x-if="selectedItem.lien_parcoursup">
                            <a :href="selectedItem.lien_parcoursup" target="_blank" rel="noopener noreferrer" class="mt-1 inline-block text-sm font-semibold text-indigo-700 underline">Voir la fiche officielle sur Parcoursup (nouvel onglet)</a>
                        </template>
                        <p x-show="!selectedItem.lien_parcoursup" class="mt-1 text-xs text-slate-500">Lien Parcoursup indisponible.</p>
                    </div>
                    <button type="button" autofocus aria-label="Fermer la fiche" @click="$refs.detailsDialog.close()" class="text-slate-500 hover:text-slate-800 text-lg font-bold">&times;</button>
                </div>

                <div x-show="comparisonItem" class="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
                    <span class="text-indigo-700">● Formation ouverte</span>
                    <span class="text-sky-700">● Formation comparée</span>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-6 text-center">
                <template x-if="mentionShareExplanation">
                    <div class="rounded-xl border border-indigo-100 bg-indigo-50 p-3 sm:col-span-2">
                        <div class="text-sm font-semibold text-indigo-700">Mes chances</div>
                        <div class="text-lg font-bold text-indigo-900" x-text="formatPercent(mentionsAtOrBelow(selectedItem, searchedMention))"></div>
                        <template x-if="comparisonItem">
                            <div class="text-lg font-bold text-sky-700" x-text="formatPercent(mentionsAtOrBelow(comparisonItem, searchedMention))"></div>
                        </template>
                        <details class="text-xs text-slate-600">
                            <summary aria-label="Comprendre le chiffre Mes chances" class="mx-auto grid h-6 w-6 cursor-pointer list-none place-items-center rounded-full border border-indigo-600 font-bold text-indigo-700">i</summary>
                            <p class="mt-1" x-text="mentionShareExplanation"></p>
                        </details>
                    </div>
                </template>
                    <div class="bg-slate-50 p-3 rounded-xl border sm:col-span-2">
                        <h3 class="text-sm font-bold text-slate-700 mb-3">Parcours de choix</h3>
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <template x-for="step in [{label: 'Candidats', field: 'voeux'}, {label: 'Classés', field: 'classes'}, {label: 'Propositions', field: 'propositions'}, {label: 'Admis', field: 'admis'}]" :key="step.field">
                                <div>
                                    <div class="text-xs text-slate-500 font-medium" x-text="step.label"></div>
                                    <div class="text-lg font-bold text-indigo-700" x-text="selectedItem[step.field]?.toLocaleString('fr-FR') ?? 'N/D'"></div>
                                    <template x-if="comparisonItem">
                                        <div class="text-lg font-bold text-sky-700" x-text="comparisonItem[step.field]?.toLocaleString('fr-FR') ?? 'N/D'"></div>
                                    </template>
                                    <p x-show="step.field === 'voeux'" class="mt-1 text-xs text-slate-600">Personnes ayant candidaté à la formation. Certaines peuvent se désister.</p>
                                    <p x-show="step.field === 'classes'" class="mt-1 text-xs text-slate-600">Candidats placés dans l’ordre d’appel de la formation en phase principale. Être classé ne garantit pas une proposition.</p>
                                    <p x-show="step.field === 'propositions'" class="mt-1 text-xs text-slate-600">Candidats ayant reçu une proposition d’admission, qu’ils l’aient acceptée ou non.</p>
                                    <p x-show="step.field === 'admis'" class="mt-1 text-xs text-slate-600">Candidats ayant accepté une proposition de cette formation.</p>
                                </div>
                            </template>
                        </div>
                    </div>
                    <div class="bg-slate-50 p-3 rounded-xl border">
                        <div class="text-xs text-slate-500 font-medium">Classement</div>
                        <div class="text-indigo-700">
                            <div class="text-lg font-bold" x-text="formatRank(selectedItem)"></div>
                            <div class="text-xs" x-show="selectedItem.score_mentions != null" x-text="formatScore(selectedItem.score_mentions)"></div>
                        </div>
                        <template x-if="comparisonItem">
                            <div class="text-sky-700">
                                <div class="text-lg font-bold" x-text="formatRank(comparisonItem)"></div>
                                <div class="text-xs" x-show="comparisonItem.score_mentions != null" x-text="formatScore(comparisonItem.score_mentions)"></div>
                            </div>
                        </template>
                    </div>
                    <div class="bg-slate-50 p-3 rounded-xl border">
                        <div class="text-xs text-slate-500 font-medium">Nb candidats / 1 place</div>
                        <div class="text-lg font-bold text-indigo-700" x-text="formatParkRatio(selectedItem)"></div>
                        <template x-if="comparisonItem">
                            <div class="text-lg font-bold text-sky-700" x-text="formatParkRatio(comparisonItem)"></div>
                        </template>
                    </div>
                    <div class="bg-slate-50 p-3 rounded-xl border">
                        <div class="text-xs text-slate-500 font-medium">Taux d’accès</div>
                        <div class="text-lg font-bold text-indigo-700" x-text="formatAccessRate(selectedItem)"></div>
                        <template x-if="comparisonItem">
                            <div class="text-lg font-bold text-sky-700" x-text="formatAccessRate(comparisonItem)"></div>
                        </template>
                        <p class="mt-1 text-xs text-slate-600">Parmi les candidats ayant confirmé un vœu en phase principale, part de ceux classés jusqu’au rang du dernier appelé de leur groupe. Ce n’est pas un taux d’admission.</p>
                    </div>
                    <div class="bg-slate-50 p-3 rounded-xl border">
                        <div class="text-xs text-slate-500 font-medium">Boursiers</div>
                        <div class="text-lg font-bold text-indigo-700" x-text="formatPercentage(selectedItem.boursiers)"></div>
                        <template x-if="comparisonItem">
                            <div class="text-lg font-bold text-sky-700" x-text="formatPercentage(comparisonItem.boursiers)"></div>
                        </template>
                    </div>
                </div>

                <div class="border-t pt-4 mb-5">
                    <div x-show="!comparisonItem">
                        <label for="comparisonSearch" class="block text-sm font-bold text-slate-700 mb-2">Comparer cette formation avec une autre</label>
                        <input id="comparisonSearch" x-ref="comparisonSearch" type="search" x-model="comparisonSearch" placeholder="Établissement - filière ou ville..." autocomplete="off" class="w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none">
                    </div>
                    <template x-if="comparisonSearch.trim() && !comparisonItem">
                        <div class="mt-2 max-h-48 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
                            <template x-for="item in comparisonMatches()" :key="item.row_id">
                                <button @click="selectComparison(item)" class="block w-full px-3 py-2 text-left hover:bg-indigo-50 break-words">
                                    <span class="block text-sm font-semibold text-slate-800" x-text="item.etab + ' — ' + item.filiere"></span>
                                    <span class="block text-xs text-slate-500" x-text="item.ville"></span>
                                </button>
                            </template>
                            <p x-show="comparisonMatches().length === 0" class="px-3 py-2 text-sm text-slate-500">Aucune formation trouvée.</p>
                        </div>
                    </template>
                    <div x-show="comparisonItem" class="mt-3 flex items-start justify-between gap-3 rounded-lg border border-sky-200 bg-sky-50 p-3">
                        <div>
                            <p class="text-xs font-semibold uppercase text-sky-700">Formation comparée</p>
                            <p class="text-sm font-bold text-slate-800" x-text="comparisonItem && (comparisonItem.etab + ' — ' + comparisonItem.filiere)"></p>
                            <p class="text-xs text-slate-600" x-text="comparisonItem && comparisonItem.ville"></p>
                        </div>
                        <button x-ref="removeComparison" @click="clearComparison()" class="shrink-0 rounded px-2 py-1 text-xs font-semibold text-sky-800 hover:bg-sky-100">Retirer</button>
                    </div>
                </div>

                <div class="border-t pt-4">
                    <h4 class="text-sm font-bold text-slate-700 mb-3">Répartition des mentions au bac des admis néo-bacheliers</h4>
                    <p x-show="selectedItem.score_mentions === null" class="mb-2 text-sm text-slate-500" x-text="'Mentions indisponibles pour la formation ouverte : ' + formatFormationScore(selectedItem)"></p>
                    <p x-show="comparisonItem && comparisonItem.score_mentions === null" class="mb-2 text-sm text-slate-500" x-text="comparisonItem && ('Mentions indisponibles pour la formation comparée : ' + formatFormationScore(comparisonItem))"></p>
                    <p x-show="typeof Chart === 'undefined'" class="text-sm text-slate-500">Le graphique n’a pas pu être chargé.</p>
                    <div x-show="typeof Chart !== 'undefined'" class="relative h-64 w-full">
                        <canvas x-ref="mentionChart"></canvas>
                    </div>
                </div>

                <div class="mt-6 pt-4 border-t flex justify-end gap-3">
                    <button type="button" @click="$refs.detailsDialog.close()" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-sm font-semibold transition">Fermer</button>
                </div>
            </div>
        </template>
    </div>
</dialog>
`;
}
