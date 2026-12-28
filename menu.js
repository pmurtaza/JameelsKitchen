/*
 * Jameel's Kitchen: all the content of the site lives in this one file.
 * It is written by the admin panel (/admin). You can also edit it by hand,
 * but keep it valid JSON between "window.KITCHEN =" and the final ";".
 *
 * categories[].items[]: name, veg (true/false), price (rupees), optional note
 *   (small text beside the name) and priceNote (small text beside the price).
 * categories[]: photo / video are paths inside media/ (video may also be an
 *   https link), alt describes the picture, credit is { text, url } for photos
 *   that are not your own (listed on credits.html) or null.
 * contact: whatsapp is digits with country code; orderButton turns ordering on.
 * charges: packing is a flat amount per order; freeAreas get free delivery;
 *   delivery is the charge for any other area (0 = "confirmed on WhatsApp").
 * payment: upiId is shown in the order sheet so customers can pay by UPI.
 */
window.KITCHEN = {
  "name": "Jameel's Kitchen",
  "tagline": "Home Kitchen · Mumbra",
  "currency": "₹",
  "contact": {
    "owner": "",
    "whatsapp": "919619446733",
    "orderButton": true
  },
  "charges": {
    "packing": 0,
    "delivery": 0,
    "freeAreas": [
      "Within 2 km of Mumbra Station",
      "Within 2 km of Fort (CST) Station"
    ]
  },
  "payment": {
    "upiId": "",
    "upiName": ""
  },
  "categories": [
    {
      "id": "parathas",
      "title": "Parathas",
      "colour": "#d9541e",
      "photo": "media/parathas.jpg",
      "video": "",
      "alt": "Aloo paratha served with dal, curd and pickle",
      "credit": {
        "text": "AjayDas, CC BY-SA 4.0, via Wikimedia Commons",
        "url": "https://commons.wikimedia.org/wiki/File:Aloo_paratha_served_with_daal%2C_curd_and_achar.jpg"
      },
      "items": [
        {
          "name": "Aloo Paratha with Chutney",
          "veg": true,
          "price": 30
        },
        {
          "name": "Palak Paratha",
          "veg": true,
          "price": 25
        },
        {
          "name": "Masala Paratha",
          "veg": true,
          "price": 20
        },
        {
          "name": "Vegetable Roti",
          "veg": true,
          "price": 15
        },
        {
          "name": "Methi Paratha",
          "veg": true,
          "price": 20
        }
      ]
    },
    {
      "id": "sandwiches",
      "title": "Sandwiches",
      "colour": "#2e7d4f",
      "photo": "media/sandwiches.jpg",
      "video": "",
      "alt": "Grilled chicken sandwich with cucumber and tomato slices",
      "credit": {
        "text": "Milanography, CC BY-SA 4.0, via Wikimedia Commons",
        "url": "https://commons.wikimedia.org/wiki/File:Chicken_sandwich_in_India.jpg"
      },
      "items": [
        {
          "name": "Chicken Mayonnaise Sandwich",
          "veg": false,
          "price": 40
        },
        {
          "name": "Chutney Cheese Sandwich",
          "veg": true,
          "price": 30
        },
        {
          "name": "Mayo Corn Sandwich",
          "veg": true,
          "price": 35
        },
        {
          "name": "Vegetable Sandwich",
          "veg": true,
          "price": 35
        }
      ]
    },
    {
      "id": "pav-burgers",
      "title": "Pav & Burgers",
      "colour": "#c0392b",
      "photo": "media/pav-burgers.jpg",
      "video": "",
      "alt": "Vada pav served in paper wraps",
      "credit": {
        "text": "Ravi Talwar, CC BY-SA 4.0, via Wikimedia Commons",
        "url": "https://commons.wikimedia.org/wiki/File:Indian_(Mumbai)_Vada_Pav.jpg"
      },
      "items": [
        {
          "name": "Chicken Cheese Burger",
          "veg": false,
          "price": 70
        },
        {
          "name": "Veg Cheese Burger",
          "veg": true,
          "price": 60
        },
        {
          "name": "Vada Pav",
          "veg": true,
          "price": 20
        },
        {
          "name": "Pav Bhaji",
          "veg": true,
          "price": 40,
          "note": "2 Pav"
        }
      ]
    },
    {
      "id": "samosa",
      "title": "Samosa",
      "colour": "#b7791f",
      "photo": "media/samosa.jpg",
      "video": "",
      "alt": "Samosa on a plate with chutneys",
      "credit": {
        "text": "Oo91, CC BY-SA 4.0, via Wikimedia Commons",
        "url": "https://commons.wikimedia.org/wiki/File:Samosa_from_indian_resto_warsaw_poland_IMG_20191001_171954_-_copy.jpg"
      },
      "items": [
        {
          "name": "Chicken Samosa",
          "veg": false,
          "price": 40,
          "priceNote": "2 pcs"
        },
        {
          "name": "Dal Samosa",
          "veg": true,
          "price": 40,
          "priceNote": "3 pcs"
        }
      ]
    },
    {
      "id": "chana-rice",
      "title": "Chana & Rice",
      "colour": "#00796b",
      "photo": "media/chana-rice.jpg",
      "video": "",
      "alt": "Plate of kanda poha with a slice of lemon",
      "credit": {
        "text": "Pranit pawar, CC BY-SA 4.0, via Wikimedia Commons",
        "url": "https://commons.wikimedia.org/wiki/File:Maharastrian_Kanda_Poha.jpg"
      },
      "items": [
        {
          "name": "Chana Bateta",
          "veg": true,
          "price": 35
        },
        {
          "name": "Sabudana Khichdi",
          "veg": true,
          "price": 40
        },
        {
          "name": "Poha",
          "veg": true,
          "price": 30
        },
        {
          "name": "Upma",
          "veg": true,
          "price": 30
        }
      ]
    },
    {
      "id": "pattice",
      "title": "Pattice",
      "colour": "#8e44ad",
      "photo": "media/pattice.jpg",
      "video": "",
      "alt": "Fried cutlets on a plate with sauce",
      "credit": {
        "text": "BKhushboo, CC BY-SA 4.0, via Wikimedia Commons",
        "url": "https://commons.wikimedia.org/wiki/File:Cutlet.jpg"
      },
      "items": [
        {
          "name": "Chicken Pattice Pav",
          "veg": false,
          "price": 25
        },
        {
          "name": "Chicken Kheema Pattice with 1 Roti",
          "veg": false,
          "price": 30
        }
      ]
    },
    {
      "id": "specials",
      "title": "Specials",
      "colour": "#a61e4d",
      "photo": "media/specials.jpg",
      "video": "",
      "alt": "Seekh kababs with roti, chutney and salad",
      "credit": {
        "text": "Miansari66, CC0, via Wikimedia Commons",
        "url": "https://commons.wikimedia.org/wiki/File:Seekh_Kabab_2.JPG"
      },
      "items": [
        {
          "name": "Chicken Seekh Roti",
          "veg": false,
          "price": 40
        },
        {
          "name": "Chicken Malai Seekh Roti",
          "veg": false,
          "price": 40
        }
      ]
    },
    {
      "id": "snacks-meals",
      "title": "Other Snacks & Meals",
      "colour": "#1f5f8b",
      "photo": "media/snacks-meals.jpg",
      "video": "",
      "alt": "Puri with aloo bhaji and chutney",
      "credit": {
        "text": "Ask27, CC BY-SA 4.0, via Wikimedia Commons",
        "url": "https://commons.wikimedia.org/wiki/File:Puri_Bhajji_in_Mumbai_Restaurant.JPG"
      },
      "items": [
        {
          "name": "Shami Kabab Pav",
          "veg": false,
          "price": 30
        },
        {
          "name": "Puri Aloo Bhaji",
          "veg": true,
          "price": 60
        },
        {
          "name": "Roti",
          "veg": true,
          "price": 7,
          "note": "Morning Delivery Only"
        },
        {
          "name": "Veg Hakka Noodles",
          "veg": true,
          "price": 30
        }
      ]
    },
    {
      "id": "healthy-bites",
      "title": "Healthy Bites",
      "colour": "#5b8c1a",
      "photo": "media/healthy-bites.jpg",
      "video": "",
      "alt": "Hara bhara kababs with dips",
      "credit": {
        "text": "Kanikatwl, CC BY-SA 4.0, via Wikimedia Commons",
        "url": "https://commons.wikimedia.org/wiki/File:Hara_bhara_kabab-.JPG"
      },
      "items": [
        {
          "name": "Spinach Pattices Hara Bhara",
          "veg": true,
          "price": 30,
          "note": "with 1 Roti"
        },
        {
          "name": "Chicken Kheema Cutlet Pav",
          "veg": false,
          "price": 30
        }
      ]
    }
  ]
};
