"""
File: seed_data.py
Authors: Enzo Flores, Jesse Kyle, Aaron Richards, Arav Sarma
Last Modified: 2026-11-30

Description:
    Standalone sample-data seeding script for Emerald City Chess Hub
    (EC-ChessHub). Populates realistic sample members, completed chess
    games (with computed K=32 Elo rating updates and one 'Former Member'
    example), upcoming club events, and announcements for local testing
    and live demos.

Strict Boundary (NFR-03):
    Does NOT import `sqlite3`. All persistence is delegated through
    `database.DatabaseManager` and `standings.elo_service.EloStandingsService`.

How to Run:
    From the project root (`422-p2/`):
        python seed_data.py
    Or against a custom database path:
        DB_PATH=data/chess_hub.db python seed_data.py
"""

import os
from typing import Dict, List, Tuple

from database import DatabaseManager, DuplicateEmailError
from standings.elo_service import EloStandingsService


# Sample UO chess club members: (name, email, skill_tier, starting_rating)
# Scope: module-level constant; Lifetime: duration of the script run.
SAMPLE_MEMBERS: List[Tuple[str, str, str, float]] = [
    ("Addison Parker", "aparker@uoregon.edu", "Tournament", 1520.0),
    ("Emma Chen", "echen@uoregon.edu", "Casual", 1310.0),
    ("Marcus Rivera", "mrivera@uoregon.edu", "Tournament", 1640.0),
    ("Sofia Patel", "spatel@uoregon.edu", "Casual", 1280.0),
    ("Liam O'Connor", "loconnor@uoregon.edu", "Beginner", 1120.0),
    ("Maya Brooks", "mbrooks@uoregon.edu", "Tournament", 1490.0),
    ("Noah Kim", "nkim@uoregon.edu", "Casual", 1245.0),
    ("Chloe Alvarez", "calvarez@uoregon.edu", "Beginner", 1080.0),
    ("Ethan Wright", "ewright@uoregon.edu", "Beginner", 1150.0),
    ("Jordan Taylor", "jtaylor@uoregon.edu", "Casual", 1260.0),  # Un-enrolled at end to demo 'Former Member'
]

# Sample completed games: (white_email, black_email, numeric_outcome)
# Outcome values: 1.0 = White win, 0.5 = Draw, 0.0 = Black win
SAMPLE_GAMES: List[Tuple[str, str, float]] = [
    ("mrivera@uoregon.edu", "aparker@uoregon.edu", 1.0),
    ("aparker@uoregon.edu", "mbrooks@uoregon.edu", 0.5),
    ("mbrooks@uoregon.edu", "echen@uoregon.edu", 1.0),
    ("echen@uoregon.edu", "spatel@uoregon.edu", 1.0),
    ("spatel@uoregon.edu", "nkim@uoregon.edu", 0.5),
    ("nkim@uoregon.edu", "loconnor@uoregon.edu", 1.0),
    ("loconnor@uoregon.edu", "calvarez@uoregon.edu", 1.0),
    ("calvarez@uoregon.edu", "ewright@uoregon.edu", 0.0),
    ("ewright@uoregon.edu", "echen@uoregon.edu", 0.0),
    ("mrivera@uoregon.edu", "mbrooks@uoregon.edu", 1.0),
    # Games involving Jordan Taylor (who is un-enrolled afterward to demonstrate FR-12)
    ("jtaylor@uoregon.edu", "echen@uoregon.edu", 0.0),
    ("aparker@uoregon.edu", "jtaylor@uoregon.edu", 1.0),
]

# Sample upcoming club events: (title, date_time, location, description)
SAMPLE_EVENTS: List[Tuple[str, str, str, str]] = [
    (
        "Thursday Beginners Night",
        "2026-12-03T18:00:00",
        "Straub Hall 145",
        "All skill levels welcome! Tonight's mini-lesson covers Pawn Endgames and Basic Checkmates, followed by casual boards.",
    ),
    (
        "Tactical Puzzles & Opening Lab",
        "2026-12-06T15:00:00",
        "EMU 119 (Diamond Lake Room)",
        "Group puzzle solving and interactive review of the Italian Game and Sicilian Defense.",
    ),
    (
        "Fall Term 5+3 Blitz Tournament",
        "2026-12-10T18:00:00",
        "EMU Ballroom",
        "Five-round Swiss blitz tournament (5 minutes + 3-second increment). Rated for club Elo standings; boards and clocks provided.",
    ),
    (
        "Finals Week Study-Break Chess",
        "2026-12-14T17:30:00",
        "Knight Library Browsing Room",
        "Relaxed unrated rapid and bughouse games to unwind during finals week. Free snacks while supplies last.",
    ),
    (
        "Winter Kickoff & Welcome Social",
        "2027-01-07T18:00:00",
        "Straub Hall 145",
        "Meet the officers, pick up a board, and get paired with players at your experience level.",
    ),
]

# Sample club announcements: (title, body)
SAMPLE_ANNOUNCEMENTS: List[Tuple[str, str]] = [
    (
        "Welcome to Emerald City Chess Hub!",
        "All weekly meeting times, room changes, social links, and club standings are now consolidated right here.",
    ),
    (
        "Room Update for Dec 10 Blitz Tournament",
        "Our Fall Blitz Tournament has been upgraded to the EMU Ballroom to fit extra boards. Arrive by 5:45 PM to check in.",
    ),
    (
        "New Chess Clocks & Beginner Sets Available",
        "We added 12 new tournament boards and digital clocks. Beginners never need to bring their own equipment.",
    ),
]


def seed_database(db_path: str) -> None:
    """
    Populates `db_path` with sample members, Elo-rated matches, events,
    and announcements using only DatabaseManager and EloStandingsService.

    Args:
        db_path: Path to the local SQLite database file.
    """
    db = DatabaseManager(db_path=db_path)

    # 1. Enroll sample members (skipping any email already present).
    email_to_id: Dict[str, int] = {}
    members_added: int = 0
    for name, email, skill_tier, start_rating in SAMPLE_MEMBERS:
        try:
            member = db.create_member(name, email, skill_tier, initial_rating=start_rating)
            email_to_id[email] = member["id"]
            members_added += 1
        except DuplicateEmailError:
            existing = db.get_member_by_email(email)
            if existing is not None:
                email_to_id[email] = existing["id"]

    # 2. Record sample games and compute Elo updates via EloStandingsService.
    games_added: int = 0
    if len(db.get_all_matches()) == 0:
        for white_email, black_email, outcome in SAMPLE_GAMES:
            if white_email in email_to_id and black_email in email_to_id:
                EloStandingsService.process_match(
                    db,
                    email_to_id[white_email],
                    email_to_id[black_email],
                    outcome,
                )
                games_added += 1

    # 3. Un-enroll Jordan Taylor so 'Former Member' history retention (FR-12) is visible.
    former_email = "jtaylor@uoregon.edu"
    if former_email in email_to_id and db.get_member_by_id(email_to_id[former_email]) is not None:
        db.unenroll_member(email_to_id[former_email])

    # 4. Seed upcoming club events if none exist yet.
    events_added: int = 0
    if len(db.get_all_events()) == 0:
        for title, date_time, location, description in SAMPLE_EVENTS:
            db.create_event(title, date_time, location, description)
            events_added += 1

    # 5. Seed club announcements if none exist yet.
    announcements_added: int = 0
    if len(db.get_all_announcements()) == 0:
        for title, body in SAMPLE_ANNOUNCEMENTS:
            db.create_announcement(title, body)
            announcements_added += 1

    # Print a concise verification summary.
    leaderboard = EloStandingsService.get_leaderboard(db)
    print(f"Seeded database at: {db_path}")
    print(
        f"  Members added: {members_added} (Active: {len(leaderboard)}, "
        f"Un-enrolled demo: 1)"
    )
    print(f"  Games recorded: {games_added}")
    print(f"  Events added: {events_added}")
    print(f"  Announcements added: {announcements_added}")
    print("\nTop 5 Current Standings:")
    for entry in leaderboard[:5]:
        print(
            f"  #{entry['rank']}  {entry['name']:<16}  "
            f"Rating: {entry['rating']:<7}  ({entry['skill_tier']})"
        )


if __name__ == "__main__":
    target_db: str = os.environ.get("DB_PATH", "data/chess_hub.db")
    seed_database(target_db)