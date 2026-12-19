
from decimal import Decimal

from app.db.session import SessionLocal
from app.models.menu import MenuItem


# Sample starting stock quantities for development.
menu_items = [
    {
        "name": "Chicken Rice",
        "description": "Basmati rice, grilled chicken and vegetables",
        "price": Decimal("90.00"),
        "category": "Rice",
        "stock_quantity": 30,
    },
    {
        "name": "Veg Meals",
        "description": "Rice, sambar, poriyal, rasam and curd",
        "price": Decimal("70.00"),
        "category": "Meals",
        "stock_quantity": 30,
    },
    {
        "name": "Paneer Rice",
        "description": "Wok-tossed rice with paneer and greens",
        "price": Decimal("85.00"),
        "category": "Rice",
        "stock_quantity": 25,
    },
    {
        "name": "Egg Noodles",
        "description": "Egg, noodles and fresh crunchy vegetables",
        "price": Decimal("80.00"),
        "category": "Rice",
        "stock_quantity": 25,
    },
    {
        "name": "Masala Dosa",
        "description": "Crisp dosa with spiced potato filling",
        "price": Decimal("55.00"),
        "category": "Breakfast",
        "stock_quantity": 30,
    },
    {
        "name": "Idli & Vada",
        "description": "Steamed idlis, vada and sambar",
        "price": Decimal("45.00"),
        "category": "Breakfast",
        "stock_quantity": 30,
    },
    {
        "name": "Lemon Rice",
        "description": "Tempered rice with peanuts and lemon",
        "price": Decimal("50.00"),
        "category": "Rice",
        "stock_quantity": 25,
    },
    {
        "name": "Chicken Sandwich",
        "description": "Toasted sandwich with chicken and salad",
        "price": Decimal("65.00"),
        "category": "Snacks",
        "stock_quantity": 20,
    },
    {
        "name": "Veg Puff",
        "description": "Flaky pastry with savoury vegetable filling",
        "price": Decimal("20.00"),
        "category": "Snacks",
        "stock_quantity": 30,
    },
    {
        "name": "Samosa",
        "description": "Crisp potato samosa with mint chutney",
        "price": Decimal("15.00"),
        "category": "Snacks",
        "stock_quantity": 30,
    },
    {
        "name": "Masala Tea",
        "description": "Freshly brewed cardamom tea",
        "price": Decimal("15.00"),
        "category": "Drinks",
        "stock_quantity": 40,
    },
    {
        "name": "Filter Coffee",
        "description": "Traditional South Indian filter coffee",
        "price": Decimal("25.00"),
        "category": "Drinks",
        "stock_quantity": 40,
    },
    {
        "name": "Lime Soda",
        "description": "Fresh lime, soda and a pinch of salt",
        "price": Decimal("25.00"),
        "category": "Drinks",
        "stock_quantity": 30,
    },
]


def seed_menu():
    db = SessionLocal()

    try:
        added = 0
        updated = 0

        for item_data in menu_items:
            existing_item = (
                db.query(MenuItem)
                .filter(MenuItem.name == item_data["name"])
                .first()
            )

            if existing_item:
                existing_item.description = item_data["description"]
                existing_item.price = item_data["price"]
                existing_item.category = item_data["category"]
                existing_item.is_available = True
                updated += 1
            else:
                new_item = MenuItem(
                    **item_data,
                    is_available=True,
                )
                db.add(new_item)
                added += 1

        # Hide the old permission-testing records.
        test_items = (
            db.query(MenuItem)
            .filter(MenuItem.name == "Test Sandwich")
            .all()
        )

        for item in test_items:
            item.is_available = False

        db.commit()

        print("Menu seeding completed!")
        print(f"New items added: {added}")
        print(f"Existing items updated: {updated}")
        print(f"Test sandwiches deactivated: {len(test_items)}")
        print(f"Total actual menu items: {len(menu_items)}")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    seed_menu()
