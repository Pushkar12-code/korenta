"""End-to-end FastAPI smoke test for Korenta v5 (1/3 Month + Full Apply + Passwordless Login + Email + LinkedIn Gate)."""
import os
import sys
import tempfile

tmp_dir = tempfile.mkdtemp(prefix="korenta_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{os.path.join(tmp_dir, 'test.db')}"
os.environ["SEED_DEMO_DATA"] = "true"
os.environ["ADMIN_EMAIL"] = "admin@korenta.in"
os.environ["ADMIN_PASSWORD"] = "test-admin-pass-123"
os.environ["SMTP_USER"] = ""
os.environ["SMTP_PASS"] = ""

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402

TINY_PNG = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\nIDATx\x9cc\x00\x01"
    b"\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
)


def run_tests():
    with TestClient(app) as client:
        # 1. 12 Domains x 6 Tasks (5 core + 1 Capstone for 3-Month track), durations = [30, 90]
        domains = client.get("/api/domains").json()
        assert len(domains) == 12
        assert sum(len(d["tasks"]) for d in domains) == 72
        for d in domains:
            assert d["durations"] == [30, 90], d["slug"]

        cloud_domain = next(d for d in domains if d["slug"] == "cloud-computing-devops")

        # 2. Invalid duration (15 days) rejected
        bad = client.post(
            "/api/auth/apply",
            json={
                "name": "Bad Duration",
                "email": "bad@test.edu",
                "mobile_number": "9876543299",
                "gender": "Male",
                "college_name": "Test College",
                "degree_branch": "BTech CSE",
                "year_semester": "3rd Year",
                "city_state": "Pune, MH",
                "domain_id": cloud_domain["id"],
                "duration_days": 15,
                "referral_source": "LinkedIn",
            },
        )
        assert bad.status_code == 422, f"Expected 422 for 15d, got {bad.status_code}"

        # 3. Full Apply Form (Auto-Approve + Console Email Fallback + 3 Months / 90 Days)
        r = client.post(
            "/api/auth/apply",
            json={
                "name": "Rohan Kulkarni",
                "email": "rohan.k@test.edu",
                "mobile_number": "+91 98765 43222",
                "gender": "Male",
                "college_name": "IIT Bombay",
                "degree_branch": "BTech CSE",
                "year_semester": "3rd Year / Sem 6",
                "city_state": "Mumbai, Maharashtra",
                "domain_id": cloud_domain["id"],
                "duration_days": 90,
                "linkedin_url": "https://linkedin.com/in/rohan-k",
                "github_url": "https://github.com/rohan-k",
                "referral_source": "LinkedIn",
            },
        )
        assert r.status_code == 201, r.text
        data = r.json()
        assert data["user"]["mobile_number"] == "9876543222"
        assert data["enrollment"]["status"] == "enrolled"
        assert data["enrollment"]["duration_days"] == 90
        assert data["enrollment"]["enrollment_id"].startswith("KR-OL-")
        assert data["email_status"]["mode"] == "console_fallback"
        eid = data["enrollment"]["id"]

        # 4. Passwordless Student Login (Email + Mobile)
        login_ok = client.post(
            "/api/auth/student-login",
            json={"email": "rohan.k@test.edu", "mobile_number": "9876543222"},
        )
        assert login_ok.status_code == 200, login_ok.text
        student_headers = {"Authorization": f"Bearer {login_ok.json()['access_token']}"}

        # Wrong mobile rejected
        assert (
            client.post(
                "/api/auth/student-login",
                json={"email": "rohan.k@test.edu", "mobile_number": "9999999999"},
            ).status_code
            == 401
        )

        # Admin blocked from passwordless student login
        assert (
            client.post(
                "/api/auth/student-login",
                json={"email": "admin@korenta.in", "mobile_number": "9876543210"},
            ).status_code
            == 403
        )

        # Demo student passwordless login works & sample cert KR-2026-0001 verifies
        assert (
            client.post(
                "/api/auth/student-login",
                json={"email": "priya.nair@example.edu", "mobile_number": "9876543211"},
            ).status_code
            == 200
        )
        assert client.get("/api/verify/KR-2026-0001").json()["verified"] is True

        # 5. Offer Letter PDF
        pdf_res = client.get(f"/api/enrollments/{eid}/offer-letter", headers=student_headers)
        assert pdf_res.status_code == 200 and pdf_res.content.startswith(b"%PDF")

        # 6. LinkedIn gate blocks early submit, then unlocks after upload
        assert (
            client.post(
                f"/api/enrollments/{eid}/submit",
                json={"github_url": "https://github.com/r/d", "demo_url": "https://r.app", "notes": "x"},
                headers=student_headers,
            ).status_code
            == 400
        )
        up = client.post(
            f"/api/enrollments/{eid}/linkedin-proof",
            files={"screenshot": ("proof.png", TINY_PNG, "image/png")},
            headers=student_headers,
        )
        assert up.status_code == 200 and up.json()["linkedin_shared"] is True
        saved_path = up.json()["linkedin_screenshot_path"]

        assert (
            client.post(
                f"/api/enrollments/{eid}/submit",
                json={"github_url": "https://github.com/r/d", "demo_url": "https://r.app", "notes": "All 5 tasks done"},
                headers=student_headers,
            ).status_code
            == 200
        )

        # 7. Secured Admin Login (Email + Password) & Approve
        admin_res = client.post(
            "/api/auth/login",
            json={
                "email": os.environ["ADMIN_EMAIL"],
                "password": os.environ["ADMIN_PASSWORD"],
            },
        )
        assert admin_res.status_code == 200
        admin_headers = {"Authorization": f"Bearer {admin_res.json()['access_token']}"}

        rev = client.post(
            f"/api/admin/enrollments/{eid}/review",
            json={"action": "approve"},
            headers=admin_headers,
        )
        assert rev.status_code == 200 and rev.json()["certificate_id"] == "KR-2026-0002"

        cert_res = client.get(f"/api/enrollments/{eid}/certificate", headers=student_headers)
        assert cert_res.status_code == 200 and cert_res.content.startswith(b"%PDF")

        # 8. Contact Us endpoint -> shows in Admin Contact Queries & status updates
        c_res = client.post(
            "/api/contact",
            json={
                "name": "Priya Verma",
                "email": "priya.v@test.edu",
                "subject": "Goodies Kit",
                "message": "When will Top Performers Goodies Kit results be announced?",
            },
        )
        assert c_res.status_code == 201, c_res.text
        cid = c_res.json()["id"]
        assert c_res.json()["status"] == "new"

        c_list = client.get("/api/admin/contacts", headers=admin_headers)
        assert c_list.status_code == 200
        assert any(item["id"] == cid for item in c_list.json())

        c_patch = client.patch(
            f"/api/admin/contacts/{cid}",
            json={"status": "reviewed"},
            headers=admin_headers,
        )
        assert c_patch.status_code == 200 and c_patch.json()["status"] == "reviewed"

        # 9. Public Portfolio, LinkedIn deep-link & Report Template (.doc)
        rohan_me = client.get("/api/auth/me", headers=student_headers).json()
        assert rohan_me["username"] and rohan_me["referral_code"]
        port_res = client.get(f"/api/portfolio/{rohan_me['username']}")
        assert port_res.status_code == 200, port_res.text
        port = port_res.json()
        assert port["has_verified_cert"] is True
        assert "linkedin.com/profile/add" in port["enrollments"][0]["linkedin_add_url"]

        rep = client.get(f"/api/enrollments/{eid}/report-template", headers=student_headers)
        assert rep.status_code == 200 and b"VIRTUAL INTERNSHIP REPORT" in rep.content

        # 10. Referral attribution via ?ref= code
        ref_signup = client.post(
            "/api/auth/apply",
            json={
                "name": "Meera Iyer",
                "email": "meera.i@test.edu",
                "mobile_number": "9876500111",
                "gender": "Female",
                "college_name": "BITS Pilani",
                "degree_branch": "BTech CS",
                "year_semester": "2nd Year",
                "city_state": "Pilani, RJ",
                "domain_id": cloud_domain["id"],
                "duration_days": 30,
                "referral_source": "College Friend",
                "referred_by": rohan_me["referral_code"],
            },
        )
        assert ref_signup.status_code == 201, ref_signup.text
        ref_stats = client.get("/api/referrals/me", headers=student_headers).json()
        assert ref_stats["referral_count"] == 1
        assert ref_stats["target_count"] == 20

        # 11. Optional Paid Upgrades (Manual UPI) + Admin fulfill
        plans = client.get("/api/upgrades/plans").json()
        assert len(plans) == 3
        up_req = client.post(
            "/api/upgrades/request",
            json={
                "plan_key": "printed_goodies_pack",
                "enrollment_id": eid,
                "upi_reference": "UTR432198765432",
                "shipping_address": "Hostel 4, IIT Bombay, Mumbai 400076",
            },
            headers=student_headers,
        )
        assert up_req.status_code == 201, up_req.text
        up_id = up_req.json()["id"]
        assert up_req.json()["amount_inr"] == 399
        assert up_req.json()["status"] == "pending"

        up_list = client.get("/api/admin/upgrades", headers=admin_headers).json()
        assert any(item["id"] == up_id for item in up_list)
        up_patch = client.patch(
            f"/api/admin/upgrades/{up_id}",
            json={"status": "fulfilled"},
            headers=admin_headers,
        )
        assert up_patch.status_code == 200 and up_patch.json()["status"] == "fulfilled"

        # 12. Public config endpoint
        cfg = client.get("/api/public-config")
        assert cfg.status_code == 200 and "whatsapp_channel_url" in cfg.json()

        # Clean up uploaded test file
        import pathlib
        f = pathlib.Path(__file__).resolve().parent.parent / saved_path.lstrip("/")
        if f.is_file():
            f.unlink()

        print("ALL KORENTA V7 SMOKE TESTS PASSED (PORTFOLIO + REFERRALS + UPGRADES + REPORT)!")


if __name__ == "__main__":
    run_tests()
