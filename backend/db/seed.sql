-- Seed an empty database or extend the original MealRoute demo in place.
-- The first six stores and twelve dishes keep their original display order.
WITH samples (position, name, address, phone, image_url) AS (
    VALUES
        (1, 'Campus Kitchen', 'Southside, Berkeley, CA', '510-555-0101', '/images/bowl.jpg'),
        (2, 'Noodle House', 'Downtown, Berkeley, CA', '510-555-0102', '/images/noodles.jpg'),
        (3, 'Golden Crust Pizza', 'Northside, Berkeley, CA', '510-555-0103', '/images/pizza.jpg'),
        (4, 'Cedar & Sumac', 'Elmwood, Berkeley, CA', '510-555-0104', '/images/falafel.jpg'),
        (5, 'Taqueria Azul', 'West Berkeley, CA', '510-555-0105', '/images/tacos.jpg'),
        (6, 'Kumo Sushi', 'North Berkeley, CA', '510-555-0106', '/images/sushi.jpg'),
        (7, 'Griddle & Bun', 'Telegraph Avenue, Berkeley, CA', '510-555-0107', '/images/smash-burger.jpg'),
        (8, 'Honeycrumb Bakery', 'Elmwood, Berkeley, CA', '510-555-0108', '/images/berry-tart.jpg'),
        (9, 'Red Lantern Sichuan', 'Downtown, Berkeley, CA', '510-555-0109', '/images/mapo-tofu.jpg'),
        (10, 'Seoul Crunch', 'Southside, Berkeley, CA', '510-555-0110', '/images/yangnyeom.jpg'),
        (11, 'Saffron Table', 'West Berkeley, CA', '510-555-0111', '/images/butter-chicken.jpg'),
        (12, 'Pearl & Pour', 'Northside, Berkeley, CA', '510-555-0112', '/images/pearl-and-pour.jpg')
),
dishes AS (
    SELECT row_number() OVER () AS position, menu.*
    FROM (VALUES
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
        ('Kumo Sushi', 'Avocado cucumber maki', 'Avocado and cucumber wrapped in nori with toasted sesame.', 8.25, '/images/maki.jpg'),
        ('Campus Kitchen', 'Lemon chicken salad', 'Grilled lemon chicken over romaine, cucumbers, cherry tomatoes and crumbled feta.', 14.25, '/images/lemon-chicken.jpg'),
        ('Campus Kitchen', 'Turkey pesto melt', 'Roast turkey, basil pesto, provolone and tomato on toasted ciabatta.', 12.75, '/images/pesto-sandwich.jpg'),
        ('Campus Kitchen', 'Salmon quinoa bowl', 'Seared salmon, quinoa, edamame and cucumber with a ginger vinaigrette.', 16.95, '/images/salmon-quinoa.jpg'),
        ('Campus Kitchen', 'Roasted tomato soup', 'Slow-roasted tomatoes blended with garlic, finished with basil oil and sourdough croutons.', 6.75, '/images/tomato-soup.jpg'),
        ('Campus Kitchen', 'Berry granola parfait', 'Greek yogurt layered with strawberries, blueberries and crunchy oat clusters.', 6.25, '/images/yogurt-parfait.jpg'),
        ('Campus Kitchen', 'Sweet potato wedges', 'Oven-roasted wedges dusted with smoked paprika, served with chive yogurt.', 5.95, '/images/sweet-potatoes.jpg'),
        ('Campus Kitchen', 'Green orchard smoothie', 'Green apple, spinach, banana and lime blended over ice.', 6.50, '/images/green-smoothie.jpg'),
        ('Griddle & Bun', 'Double smash burger', 'Two griddled beef patties, melted American cheese, pickles and house sauce on brioche.', 13.95, '/images/smash-burger.jpg'),
        ('Griddle & Bun', 'Crispy chicken sandwich', 'Buttermilk fried chicken, shredded cabbage, dill pickles and pepper mayo.', 12.95, '/images/chicken-burger.jpg'),
        ('Griddle & Bun', 'Mushroom Swiss burger', 'A beef patty covered in sautéed mushrooms, Swiss cheese and garlic aioli.', 13.50, '/images/mushroom-burger.jpg'),
        ('Griddle & Bun', 'Black bean burger', 'A black bean patty with sliced avocado, tomato, lettuce and chipotle mayo.', 11.95, '/images/veggie-burger.jpg'),
        ('Griddle & Bun', 'Chili cheese dog', 'A split-top bun with a grilled beef frank, house chili, cheddar and diced onions.', 8.75, '/images/chili-dog.jpg'),
        ('Griddle & Bun', 'Garlic parmesan fries', 'Thin fries tossed with roasted garlic, grated parmesan and parsley.', 5.75, '/images/garlic-fries.jpg'),
        ('Griddle & Bun', 'Beer-battered onion rings', 'Thick, crisp onion rings served with smoky paprika dip.', 6.50, '/images/onion-rings.jpg'),
        ('Griddle & Bun', 'Vanilla bean shake', 'Vanilla bean ice cream, whole milk and whipped cream with a cherry on top.', 6.25, '/images/vanilla-shake.jpg'),
        ('Griddle & Bun', 'Root beer float', 'Cold root beer poured over a scoop of vanilla ice cream.', 5.95, '/images/root-beer.jpg'),
        ('Noodle House', 'Spicy miso ramen', 'Red miso broth, ground pork, sweet corn and scallions topped with chile oil.', 16.25, '/images/miso-ramen.jpg'),
        ('Noodle House', 'Beef udon', 'Thick udon in a light dashi broth with shaved beef, onions and scallions.', 15.95, '/images/beef-udon.jpg'),
        ('Noodle House', 'Sesame soba salad', 'Chilled buckwheat noodles, shredded carrots and cucumber in sesame dressing.', 12.75, '/images/cold-soba.jpg'),
        ('Noodle House', 'Chicken katsu rice', 'Panko-crusted chicken cutlet with steamed rice, cabbage and tangy katsu sauce.', 14.50, '/images/katsu-rice.jpg'),
        ('Noodle House', 'Chicken karaage', 'Ginger and soy marinated chicken bites, fried until crisp and served with lemon.', 8.75, '/images/karaage.jpg'),
        ('Noodle House', 'Sea salt edamame', 'Warm soybean pods tossed with flaky sea salt.', 4.95, '/images/edamame.jpg'),
        ('Noodle House', 'Yuzu sparkling lemonade', 'Tart yuzu juice, fresh lemon and sparkling water over ice.', 4.75, '/images/yuzu-soda.jpg'),
        ('Honeycrumb Bakery', 'Summer berry tart', 'A buttery pastry shell filled with vanilla custard, raspberries and blueberries.', 7.50, '/images/berry-tart.jpg'),
        ('Honeycrumb Bakery', 'Chocolate ganache cake', 'Two layers of dark chocolate sponge with bittersweet ganache and cocoa curls.', 8.25, '/images/choc-cake.jpg'),
        ('Honeycrumb Bakery', 'Basque cheesecake', 'A caramelized top and a soft, creamy center with a hint of vanilla.', 7.95, '/images/cheesecake.jpg'),
        ('Honeycrumb Bakery', 'Almond croissant', 'Twice-baked croissant filled with almond cream, topped with sliced almonds.', 5.75, '/images/almond-croissant.jpg'),
        ('Honeycrumb Bakery', 'Sea salt chocolate chip cookie', 'Brown butter cookie with dark chocolate chunks and flakes of sea salt.', 3.95, '/images/cookie.jpg'),
        ('Honeycrumb Bakery', 'Matcha cream roll', 'Green tea sponge wrapped around lightly sweetened whipped cream.', 6.95, '/images/matcha-roll.jpg'),
        ('Honeycrumb Bakery', 'Lemon shortbread bar', 'Sharp lemon curd on a crumbly shortbread base, dusted with sugar.', 4.75, '/images/lemon-bar.jpg'),
        ('Honeycrumb Bakery', 'Classic tiramisu', 'Espresso-soaked ladyfingers layered with mascarpone cream and cocoa.', 7.95, '/images/tiramisu.jpg'),
        ('Honeycrumb Bakery', 'Iced peach tea', 'Cold-brewed black tea with peach slices and a sprig of mint.', 4.50, '/images/peach-tea.jpg'),
        ('Golden Crust Pizza', 'Hot honey pepperoni', 'Crisp pepperoni cups, mozzarella and chile-infused honey on a tomato base.', 19.50, '/images/pepperoni.jpg'),
        ('Golden Crust Pizza', 'Basil pesto pizza', 'Basil pesto, cherry tomatoes, torn burrata and toasted pine nuts.', 19.95, '/images/pesto-pizza.jpg'),
        ('Golden Crust Pizza', 'Sausage and peppers pizza', 'Italian sausage, roasted red peppers, red onion and mozzarella.', 20.50, '/images/sausage-pizza.jpg'),
        ('Golden Crust Pizza', 'Garlic knots', 'Soft dough knots brushed with garlic butter and parsley, with marinara for dipping.', 6.95, '/images/garlic-knots.jpg'),
        ('Golden Crust Pizza', 'Caprese salad', 'Sliced tomatoes, fresh mozzarella and basil with balsamic glaze.', 9.25, '/images/caprese.jpg'),
        ('Golden Crust Pizza', 'Baked rigatoni', 'Ridged pasta tubes tossed in tomato ragù and baked under a layer of mozzarella.', 14.50, '/images/baked-rigatoni.jpg'),
        ('Golden Crust Pizza', 'Blood orange soda', 'Sparkling blood orange juice with a twist of citrus peel.', 4.50, '/images/blood-orange.jpg'),
        ('Red Lantern Sichuan', 'Mapo tofu', 'Silken tofu and minced beef simmered in fermented broad bean paste and Sichuan pepper oil.', 14.75, '/images/mapo-tofu.jpg'),
        ('Red Lantern Sichuan', 'Dan dan noodles', 'Wheat noodles with minced pork, preserved mustard greens and a spicy sesame sauce.', 13.50, '/images/dan-dan.jpg'),
        ('Red Lantern Sichuan', 'Kung pao chicken', 'Wok-seared chicken, toasted peanuts, dried chiles and scallions in a tangy glaze.', 16.25, '/images/kung-pao.jpg'),
        ('Red Lantern Sichuan', 'Twice-cooked pork', 'Thin slices of pork belly stir-fried with leeks, peppers and spicy bean paste.', 17.50, '/images/twice-pork.jpg'),
        ('Red Lantern Sichuan', 'Dry-fried green beans', 'Blistered green beans tossed with garlic, dried chile and preserved vegetables.', 11.95, '/images/dry-beans.jpg'),
        ('Red Lantern Sichuan', 'Sichuan chile fish', 'Tender white fish fillets in a fragrant red broth with bean sprouts and dried chiles.', 20.95, '/images/fish-soup.jpg'),
        ('Red Lantern Sichuan', 'Red oil wontons', 'Pork wontons dressed in chile oil, black vinegar and toasted sesame.', 9.75, '/images/wontons.jpg'),
        ('Red Lantern Sichuan', 'Smashed cucumber salad', 'Cool cucumber chunks dressed with crushed garlic, black vinegar and sesame oil.', 6.75, '/images/cucumber.jpg'),
        ('Red Lantern Sichuan', 'Chilled sour plum tea', 'A sweet and tart infusion of smoked plum and hawthorn, served over ice.', 4.50, '/images/plum-drink.jpg'),
        ('Cedar & Sumac', 'Chicken shawarma plate', 'Spiced chicken shaved over turmeric rice with pickled turnips, salad and garlic sauce.', 16.95, '/images/shawarma.jpg'),
        ('Cedar & Sumac', 'Lamb kofta skewers', 'Chargrilled ground lamb with parsley and cumin, served with warm flatbread and yogurt.', 18.25, '/images/lamb-kofta.jpg'),
        ('Cedar & Sumac', 'Grilled halloumi salad', 'Seared halloumi over cucumber, tomato, olives and arugula with lemon dressing.', 13.75, '/images/halloumi.jpg'),
        ('Cedar & Sumac', 'Smoky baba ganoush', 'Fire-roasted eggplant mashed with tahini, garlic and lemon, served with pita.', 7.95, '/images/baba-ganoush.jpg'),
        ('Cedar & Sumac', 'Parsley tabbouleh', 'Finely chopped parsley, ripe tomatoes, bulgur and fresh mint with lemon juice.', 7.50, '/images/tabbouleh.jpg'),
        ('Cedar & Sumac', 'Pistachio baklava', 'Buttered phyllo layered with crushed pistachios and orange blossom syrup.', 5.95, '/images/baklava.jpg'),
        ('Cedar & Sumac', 'Mint lemonade', 'Freshly squeezed lemon blended with mint, cane sugar and ice.', 4.95, '/images/mint-lemonade.jpg'),
        ('Seoul Crunch', 'Yangnyeom fried chicken', 'Double-fried chicken coated in a sweet, spicy gochujang glaze with sesame.', 15.95, '/images/yangnyeom.jpg'),
        ('Seoul Crunch', 'Soy garlic wings', 'Crispy wings brushed with a sticky soy and roasted garlic glaze.', 14.95, '/images/soy-garlic.jpg'),
        ('Seoul Crunch', 'Snow cheese chicken', 'Crunchy boneless fried chicken dusted with a savory white cheddar seasoning.', 15.25, '/images/snow-chicken.jpg'),
        ('Seoul Crunch', 'Beef bulgogi bowl', 'Thinly sliced marinated beef, scallions and sesame over steamed rice.', 16.75, '/images/bulgogi.jpg'),
        ('Seoul Crunch', 'Kimchi fried rice', 'Pan-fried rice with aged kimchi, toasted seaweed and a sunny-side-up egg.', 12.95, '/images/kimchi-rice.jpg'),
        ('Seoul Crunch', 'Street-style tteokbokki', 'Chewy rice cakes and fish cakes simmered in spicy red pepper sauce.', 10.95, '/images/tteokbokki.jpg'),
        ('Seoul Crunch', 'Sizzling corn cheese', 'Sweet corn baked with mozzarella and a sprinkle of chopped scallions.', 7.50, '/images/corn-cheese.jpg'),
        ('Seoul Crunch', 'House cabbage kimchi', 'Fermented napa cabbage seasoned with Korean chile, radish and ginger.', 4.25, '/images/kimchi.jpg'),
        ('Seoul Crunch', 'Honey citron iced tea', 'Korean yuja marmalade stirred into chilled tea with thin strips of citrus peel.', 4.95, '/images/honey-citron.jpg'),
        ('Taqueria Azul', 'Carnitas burrito', 'Slow-cooked pork, pinto beans, rice and pico de gallo in a toasted flour tortilla.', 13.25, '/images/carnitas.jpg'),
        ('Taqueria Azul', 'Baja shrimp tacos', 'Three tacos with crisp shrimp, shredded cabbage, lime crema and radish.', 14.95, '/images/shrimp-tacos.jpg'),
        ('Taqueria Azul', 'Carne asada bowl', 'Citrus-marinated grilled steak, cilantro rice, beans and fresh guacamole.', 15.50, '/images/asada-bowl.jpg'),
        ('Taqueria Azul', 'Chicken enchiladas verdes', 'Corn tortillas filled with shredded chicken, baked in tomatillo salsa and topped with queso fresco.', 14.25, '/images/enchiladas.jpg'),
        ('Taqueria Azul', 'Street corn', 'Charred corn on the cob finished with cotija, chile powder and a squeeze of lime.', 5.75, '/images/elote.jpg'),
        ('Taqueria Azul', 'Cinnamon churros', 'Warm churros tossed in cinnamon sugar, served with dark chocolate sauce.', 6.25, '/images/churros.jpg'),
        ('Taqueria Azul', 'Rice horchata', 'Chilled rice milk steeped with cinnamon and vanilla, poured over ice.', 4.95, '/images/horchata.jpg'),
        ('Saffron Table', 'Butter chicken', 'Tandoori chicken simmered in a creamy tomato gravy with fenugreek and ginger.', 17.25, '/images/butter-chicken.jpg'),
        ('Saffron Table', 'Saag paneer', 'Cubes of fresh paneer in a velvety spinach sauce with garlic and cumin.', 15.75, '/images/saag-paneer.jpg'),
        ('Saffron Table', 'Lamb rogan josh', 'Slow-braised lamb in a rich Kashmiri chile gravy with cardamom and cloves.', 19.50, '/images/lamb-rogan.jpg'),
        ('Saffron Table', 'Chana masala', 'Chickpeas cooked with tomatoes, ginger and a tangy blend of ground spices.', 13.95, '/images/chana.jpg'),
        ('Saffron Table', 'Chicken biryani', 'Fragrant basmati rice layered with spiced chicken, fried onions and mint.', 16.95, '/images/biryani.jpg'),
        ('Saffron Table', 'Potato samosas', 'Two golden pastries filled with spiced potatoes and peas, with mint chutney.', 6.75, '/images/samosa.jpg'),
        ('Saffron Table', 'Garlic naan', 'Tandoor-baked flatbread brushed with garlic butter and cilantro.', 4.25, '/images/naan.jpg'),
        ('Saffron Table', 'Gulab jamun', 'Soft milk dumplings soaked in warm cardamom syrup with crushed pistachios.', 5.75, '/images/gulab.jpg'),
        ('Saffron Table', 'Mango lassi', 'Alphonso mango and yogurt blended smooth with a touch of cardamom.', 5.50, '/images/lassi.jpg'),
        ('Kumo Sushi', 'Spicy tuna roll', 'Chopped tuna, cucumber and spicy mayo wrapped in seasoned rice with sesame.', 12.95, '/images/spicy-tuna.jpg'),
        ('Kumo Sushi', 'Dragon roll', 'Shrimp tempura and cucumber topped with avocado, eel sauce and sesame.', 16.95, '/images/dragon-roll.jpg'),
        ('Kumo Sushi', 'Salmon sashimi', 'Thick slices of salmon with shredded daikon, shiso and wasabi.', 17.95, '/images/salmon-sashimi.jpg'),
        ('Kumo Sushi', 'Chirashi bowl', 'Sliced tuna, salmon, shrimp and tamago over vinegared sushi rice.', 21.95, '/images/chirashi.jpg'),
        ('Kumo Sushi', 'Shrimp tempura', 'Lightly battered prawns fried to order with a ginger daikon dipping sauce.', 11.75, '/images/tempura.jpg'),
        ('Kumo Sushi', 'Tofu miso soup', 'Dashi and white miso with silken tofu, wakame and sliced scallions.', 3.95, '/images/miso-soup.jpg'),
        ('Kumo Sushi', 'Mochi ice cream', 'Mango, strawberry and matcha ice cream wrapped in soft rice dough.', 6.50, '/images/mochi.jpg'),
        ('Pearl & Pour', 'Brown sugar boba', 'Fresh milk swirled with dark brown sugar syrup and chewy tapioca pearls.', 6.75, '/images/brown-sugar-boba.jpg'),
        ('Pearl & Pour', 'Jasmine milk tea', 'Cold-steeped jasmine green tea shaken with fresh milk and ice.', 5.50, '/images/jasmine-tea.jpg'),
        ('Pearl & Pour', 'Taro pearl milk', 'Creamy purple taro milk with soft black tapioca pearls.', 6.50, '/images/taro-boba.jpg'),
        ('Pearl & Pour', 'Strawberry matcha latte', 'Fresh strawberry purée layered with milk and whisked matcha.', 7.25, '/images/matcha-latte.jpg'),
        ('Pearl & Pour', 'Passion fruit green tea', 'Jasmine tea shaken with passion fruit pulp, fresh citrus and ice.', 5.95, '/images/passion-tea.jpg'),
        ('Pearl & Pour', 'Vietnamese iced coffee', 'Strong dark roast coffee poured over condensed milk and ice.', 5.75, '/images/coffee.jpg'),
        ('Pearl & Pour', 'Honey oat latte', 'Espresso with steamed oat milk and a drizzle of wildflower honey.', 6.25, '/images/coffee-latte.jpg'),
        ('Pearl & Pour', 'Egg custard tart', 'A flaky pastry shell filled with silky egg custard and baked until golden.', 3.75, '/images/egg-tart.jpg'),
        ('Pearl & Pour', 'Hong Kong bubble waffle', 'A warm waffle with crisp edges and soft, airy pockets, dusted with powdered sugar.', 6.95, '/images/bubble-waffle.jpg')
    ) AS menu(store, dish, description, price, image_url)
),
existing AS (
    SELECT r.id, r.name, s.position
    FROM restaurants r JOIN samples s USING (name, address, phone, image_url)
),
eligible AS (
    -- Require all six original stores and reject unrecognized or duplicate catalog rows.
    SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM restaurants) OR (
        (SELECT count(DISTINCT position) FROM existing WHERE position <= 6) = 6
        AND (SELECT count(DISTINCT position) FROM existing) = (SELECT count(*) FROM restaurants)
        AND NOT EXISTS (
            SELECT r.name, m.name, m.image_url FROM menu_items m JOIN restaurants r ON r.id = m.restaurant_id
            EXCEPT ALL
            SELECT store, dish, image_url FROM dishes
        )
    )
),
added AS (
    INSERT INTO restaurants (name, address, phone, image_url)
    SELECT s.name, s.address, s.phone, s.image_url FROM samples s
    WHERE EXISTS (SELECT 1 FROM eligible)
      AND NOT EXISTS (SELECT 1 FROM existing e WHERE e.position = s.position)
    ORDER BY s.position
    RETURNING id, name
),
stores AS (
    SELECT id, name FROM existing WHERE EXISTS (SELECT 1 FROM eligible)
    UNION ALL
    SELECT id, name FROM added
)
INSERT INTO menu_items (restaurant_id, name, description, price, image_url)
SELECT s.id, d.dish, d.description, d.price, d.image_url
FROM stores s JOIN dishes d ON d.store = s.name
WHERE NOT EXISTS (SELECT 1 FROM menu_items m WHERE m.restaurant_id = s.id AND m.name = d.dish)
ORDER BY d.position;
