from core.database import Database


def main() -> None:
    database = Database()
    database._drop_all()
    database.init()
    database.seed()
    print(f"Seeded Veil demo database at {database.path}")


if __name__ == "__main__":
    main()
