import csv
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

import build
from build import assign_mention_ranks, mention_score


class FormationDetailsTests(unittest.TestCase):
    def test_build_exports_session_admissions_capacity_and_official_link(self):
        required_fields = [aliases[0] for aliases in build.COLUMN_ALIASES.values()]
        link = "https://dossierappel.parcoursup.fr/Candidats/public/fiches/afficherFicheFormation?g_ta_cod=2519"
        with TemporaryDirectory() as directory:
            source = Path(directory) / "formations.csv"
            output = Path(directory) / "data.json"
            with source.open("w", encoding="utf-8", newline="") as stream:
                writer = csv.writer(stream, delimiter=";")
                writer.writerow([
                    *required_fields, "Session",
                    "Effectif total des candidats ayant accepté la proposition de l’établissement (admis)",
                    "Lien de la formation sur la plateforme Parcoursup",
                    "Taux d’accès",
                    "Effectif total des candidats classés par l’établissement en phase principale",
                    "Effectif total des candidats ayant reçu une proposition d’admission de la part de l’établissement",
                    "% d’admis néo bacheliers généraux",
                    "% d’admis néo bacheliers technologiques",
                    "% d’admis néo bacheliers professionnels",
                    "% d’admis néo bacheliers boursiers",
                    "Dont effectif des admis néo bacheliers avec mention Très Bien au bac",
                ])
                writer.writerow(["Lycée A", "Paris", "Paris", "BTS", 1000, 1300, 2025, 720, link, "28,5", 900, 850, "40,5", 50, 0, "12,5", 1])
                writer.writerow(["Lycée B", "Lyon", "Lyon", "BTS", 0, 40, 2025, 0, "", "0", 0, 0, "", "", "", "0", 0])
                writer.writerow(["Lycée C", "Nice", "Nice", "BTS", "", "", "", "", "https://parcoursup.fr.example.org", "", "", "", "", "", "", ""])
            with patch.object(build, "CSV_FILE", source), patch.object(build, "JSON_OUTPUT", output):
                build.process_parcoursup()
            rows = json.loads(output.read_text(encoding="utf-8"))

        self.assertEqual(
            [(row["admis"], row["cap"], row["session"], row["lien_parcoursup"]) for row in rows],
            [(720, 1000, "2025", link), (0, 0, "2025", ""), (None, None, "", "")],
        )
        self.assertEqual([row["voeux"] for row in rows], [1300, 40, None])
        self.assertEqual([row["taux_acces"] for row in rows], [28.5, 0, None])
        self.assertEqual([row["classes"] for row in rows], [900, 0, None])
        self.assertEqual([row["propositions"] for row in rows], [850, 0, None])
        self.assertEqual([row["threshold_size"] for row in rows], [10, 10, 10])
        self.assertEqual(rows[0]["bacs"], {"general": 40.5, "techno": 50, "pro": 0})
        self.assertEqual(rows[1]["bacs"], {"general": None, "techno": None, "pro": None})
        self.assertEqual([row["boursiers"] for row in rows], [12.5, 0, None])
        self.assertEqual([row["mention_counts"]["tb"] for row in rows], [1, 0, None])

    def test_counts_reject_invalid_values_instead_of_truncating(self):
        self.assertEqual(build.clean_num("1\u202f200", "cap", 2), 1200)
        for value in ("2,9", "-1"):
            with self.subTest(value=value):
                with self.assertRaisesRegex(ValueError, "Effectif invalide.*cap.*ligne 2"):
                    build.clean_num(value, "cap", 2)

    def test_choice_counts_are_optional_when_columns_are_absent(self):
        fields = [aliases[0] for aliases in build.COLUMN_ALIASES.values()]
        columns = build.resolve_columns(fields)
        self.assertIsNone(columns["classes"])
        self.assertIsNone(columns["propositions"])
        self.assertEqual(columns["bacs"], {"general": None, "techno": None, "pro": None})


class MentionRankingTests(unittest.TestCase):
    def test_pure_profiles_follow_the_mention_weights(self):
        formations = [
            {"mentions": {"tb_fel": 0, "tb": 0, "b": 0, "ab": 0, "sans": 100}},
            {"mentions": {"tb_fel": 0, "tb": 0, "b": 0, "ab": 100, "sans": 0}},
            {"mentions": {"tb_fel": 0, "tb": 0, "b": 100, "ab": 0, "sans": 0}},
            {"mentions": {"tb_fel": 0, "tb": 100, "b": 0, "ab": 0, "sans": 0}},
            {"mentions": {"tb_fel": 100, "tb": 0, "b": 0, "ab": 0, "sans": 0}},
        ]
        for formation in formations:
            formation["admis"] = 10

        assign_mention_ranks(formations)

        self.assertEqual(
            [formation["rang_mentions"] for formation in reversed(formations)],
            [1, 2, 3, 4, 5],
        )
        self.assertEqual(
            [formation["score_mentions"] for formation in formations],
            [0, 25, 50, 75, 100],
        )

    def test_weighted_average_accounts_for_the_whole_distribution(self):
        few_top_mentions = {"tb_fel": 10, "tb": 0, "b": 0, "ab": 0, "sans": 90}
        mostly_tb = {"tb_fel": 0, "tb": 90, "b": 10, "ab": 0, "sans": 0}

        self.assertEqual(mention_score(few_top_mentions), 10)
        self.assertEqual(mention_score(mostly_tb), 72.5)

    def test_score_normalizes_percentages_that_do_not_sum_to_100(self):
        mentions = {"tb_fel": 0, "tb": 0, "b": 34, "ab": 0, "sans": 65}
        self.assertEqual(mention_score(mentions), 17.17)

    def test_equal_normalized_profiles_share_a_competition_rank(self):
        formations = [
            {"mentions": {"tb_fel": 0, "tb": 10, "b": 20, "ab": 30, "sans": 40}},
            {"mentions": {"tb_fel": 0, "tb": 20, "b": 40, "ab": 60, "sans": 80}},
            {"mentions": {"tb_fel": 0, "tb": 0, "b": 0, "ab": 50, "sans": 50}},
        ]
        for formation in formations:
            formation["admis"] = 10

        assign_mention_ranks(formations)

        self.assertEqual(
            [formation["rang_mentions"] for formation in formations],
            [1, 1, 3],
        )

    def test_missing_mentions_have_no_rank(self):
        formations = [
            {"mentions": {"tb_fel": 0, "tb": 0, "b": 0, "ab": 0, "sans": 0}},
            {"mentions": {"tb_fel": None, "tb": 0, "b": 50, "ab": 25, "sans": 25}},
            {"mentions": {"tb_fel": 0, "tb": 0, "b": 0, "ab": 0, "sans": 100}},
        ]
        for formation in formations:
            formation["admis"] = 10
        assign_mention_ranks(formations)
        self.assertEqual([item["rang_mentions"] for item in formations], [None, None, 1])
        self.assertEqual([item["score_mentions"] for item in formations], [None, None, 0])

    def test_small_and_unknown_cohorts_are_excluded_from_ranking(self):
        strong = {"tb_fel": 100, "tb": 0, "b": 0, "ab": 0, "sans": 0}
        weaker = {"tb_fel": 0, "tb": 0, "b": 100, "ab": 0, "sans": 0}
        formations = [
            {"admis": 0, "mentions": strong},
            {"admis": 9, "mentions": strong},
            {"admis": None, "mentions": strong},
            {"admis": 10, "mentions": weaker},
            {"admis": 11, "mentions": weaker},
        ]

        assign_mention_ranks(formations)

        self.assertEqual([item["rang_mentions"] for item in formations], [None, None, None, 1, 1])
        self.assertEqual([item["score_mentions"] for item in formations], [None, None, None, 50, 50])


if __name__ == "__main__":
    unittest.main()
