-- Fictional restaurants and menu photography for the demo. Never mix sample rows into an existing catalog.
WITH stores AS (
    INSERT INTO restaurants (name, address, phone, image_url)
    SELECT name, address, phone, image_url FROM (VALUES
        ('Campus Kitchen', 'Southside, Berkeley, CA', '510-555-0101', '/images/bowl.jpg'),
        ('Noodle House', 'Downtown, Berkeley, CA', '510-555-0102', '/images/noodles.jpg'),
        ('Golden Crust Pizza', 'Northside, Berkeley, CA', '510-555-0103', '/images/pizza.jpg'),
        ('Cedar & Sumac', 'Elmwood, Berkeley, CA', '510-555-0104', '/images/falafel.jpg'),
        ('Taqueria Azul', 'West Berkeley, CA', '510-555-0105', '/images/tacos.jpg'),
        ('Kumo Sushi', 'North Berkeley, CA', '510-555-0106', '/images/sushi.jpg')
    ) AS samples(name, address, phone, image_url)
    WHERE NOT EXISTS (SELECT 1 FROM restaurants)
    RETURNING id, name
)
INSERT INTO menu_items (restaurant_id, name, description, price, image_url)
SELECT stores.id, dish, description, price, image_url
FROM stores JOIN (VALUES
    ('Campus Kitchen', 'Garden grain bowl', 'Roasted sweet potato, quinoa, avocado and greens with lemon dressing.', 12.50, '/images/bowl.jpg'),
    ('Campus Kitchen', 'Avocado toast', 'Sourdough, smashed avocado, a fried egg and a pinch of chile flakes.', 9.75, '/images/toast.jpg'),
    ('Noodle House', 'Shoyu ramen', 'Springy noodles in soy broth with chashu, scallions and a jammy egg.', 15.25, '/images/noodles.jpg'),
    ('Noodle House', 'Pork gyoza', 'Six pan-seared dumplings with a soy and rice vinegar dip.', 7.95, '/images/gyoza.jpg'),
    ('Golden Crust Pizza', 'Margherita pizza', 'Tomato, fresh mozzarella, basil and olive oil on a blistered crust.', 16.00, '/images/pizza.jpg'),
    ('Golden Crust Pizza', 'Wild mushroom pizza', 'Roasted mushrooms, caramelized onions, thyme and mozzarella.', 18.50, '/images/mushroom.jpg'),
    ('Cedar & Sumac', 'Falafel wrap', 'Crispy chickpea falafel, cabbage, herbs and lemon tahini in a warm flatbread.', 11.95, '/images/falafel.jpg'),
    ('Cedar & Sumac', 'Hummus and pita', 'Whipped chickpeas, tahini, smoked paprika and extra virgin olive oil.', 6.50, '/images/hummus.jpg'),
    ('Taqueria Azul', 'Tacos al pastor', 'Three corn tortillas with marinated pork, pineapple, onion and cilantro.', 12.00, '/images/tacos.jpg'),
    ('Taqueria Azul', 'Cheese quesadilla', 'A grilled tortilla filled with melted cheese, served with guacamole.', 8.50, '/images/quesadilla.jpg'),
    ('Kumo Sushi', 'Nigiri selection', 'Salmon and tuna over hand-pressed seasoned rice with wasabi.', 19.95, '/images/sushi.jpg'),
    ('Kumo Sushi', 'Avocado cucumber maki', 'Avocado and cucumber wrapped in nori with toasted sesame.', 8.25, '/images/maki.jpg')
) AS dishes(store, dish, description, price, image_url) ON stores.name = dishes.store;
