"""Exercise worker queue behavior without contacting a provider."""
import os
import unittest
from unittest.mock import patch

from workers import campus


class WorkerTests(unittest.TestCase):
    @patch.dict(os.environ, {}, clear=True)
    @patch.object(campus, "database")
    def test_missing_embedding_settings_leave_queue_untouched(self, database):
        with self.assertRaisesRegex(ValueError, "EMBEDDING_API_KEY"):
            campus.index_next()
        database.assert_not_called()

    @patch.dict(os.environ, {"RESEND_API_KEY": "test", "MAIL_FROM": "from@example.invalid",
                             "STAFF_EMAIL": "staff@example.invalid", "NEXT_PUBLIC_SITE_URL": "https://campus.invalid"})
    @patch.object(campus, "request")
    @patch.object(campus, "database")
    def test_failed_delivery_remains_pending_and_reuses_key(self, database, request):
        job = {"id": "test-id"}
        database.side_effect = [[job], [job], None]
        request.side_effect = [TimeoutError(), {}]
        with self.assertRaises(TimeoutError):
            campus.notify_staff()
        self.assertEqual(database.call_count, 1)
        campus.notify_staff()
        first, second = request.call_args_list
        self.assertEqual(first, second)
        self.assertEqual(first.args[1]["Idempotency-Key"], "grievance-test-id")
        self.assertEqual(first.args[2]["text"], "Sign in to the grievance queue: https://campus.invalid/complaints/admin")
        database.assert_called_with("urgent_notifications?id=eq.test-id", {"sent_at": "now()"}, "PATCH")

    @patch.dict(os.environ, {"EMBEDDING_API_KEY": "test", "EMBEDDING_MODEL": "test"})
    @patch.object(campus, "extract", side_effect=ValueError("No readable text"))
    @patch.object(campus, "request", return_value=b"pdf fixture")
    @patch.object(campus, "database")
    def test_unreadable_edition_only_fails_its_own_lease(self, database, request, extract):
        job = {"id": "edition", "lease_id": "current-lease", "source": "2026/Student guide #2.pdf"}
        database.side_effect = [[job], None]

        with self.assertRaisesRegex(ValueError, "No readable text"):
            campus.index_next()

        request.assert_called_once_with(
            campus.BASE + "/storage/v1/object/authenticated/campus-documents/2026/Student%20guide%20%232.pdf",
            campus.DB_HEADERS, binary=True)
        extract.assert_called_once_with(b"pdf fixture")
        self.assertEqual(database.call_count, 2)
        database.assert_called_with("documents?id=eq.edition&lease_id=eq.current-lease",
                                    {"state": "failed", "lease_id": None}, "PATCH")

    @patch.dict(os.environ, {"RESEND_API_KEY": "test", "MAIL_FROM": "from@example.invalid",
                             "STAFF_EMAIL": "staff@example.invalid", "NEXT_PUBLIC_SITE_URL": "https://campus.invalid"})
    @patch.object(campus, "request", side_effect=[TimeoutError(), {}])
    @patch.object(campus, "database")
    def test_timeout_does_not_block_next_notification(self, database, request):
        database.side_effect = [[{"id": "first"}, {"id": "second"}], None]
        with self.assertRaises(TimeoutError):
            campus.notify_staff()
        self.assertEqual(request.call_count, 2)
        self.assertEqual(database.call_count, 2)
        database.assert_called_with("urgent_notifications?id=eq.second", {"sent_at": "now()"}, "PATCH")
