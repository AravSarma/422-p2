"""
File: standings/__init__.py
Project: Emerald City Chess Hub (EC-ChessHub) — CS 422 Project 2
Author: Enzo Flores (Standings & Docker Lead)  with AI assistance
Created: November 24, 2026
Last Modified: December 1, 2026

Purpose:
    Standings module public interface for Emerald City Chess Hub.
    Exposes Elo calculation services and typed schemas while keeping internal structure encapsulated.
"""

from .elo_service import (
    EloStandingsService,
    DatabaseProtocol,
    MemberDict,
    LeaderboardEntry,
)

__all__ = [
    "EloStandingsService",
    "DatabaseProtocol",
    "MemberDict",
    "LeaderboardEntry",
]