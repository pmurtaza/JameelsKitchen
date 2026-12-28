/*
 * Jameel's Kitchen: all the content of the site lives in this one file.
 *
 * To change a price: edit the `price` number of the item (prices are in rupees).
 * To add a dish:     add a line { name: '...', veg: true, price: 00 } to the right category.
 * `veg`: true shows the green veg symbol, false the non-veg symbol; the Veg / Non-veg
 *   filters at the top of the page use it too.
 * `note` is optional small text shown beside the dish or price, e.g. '2 pcs'.
 *
 * Each category has one media slot at the top of its card:
 *   photo:  path to an image, e.g. 'media/parathas.jpg'
 *   video:  path to a video,  e.g. 'media/parathas.mp4'  (shown instead of the photo;
 *           the photo then becomes the still shown before the video plays)
 *   alt:    one line describing the photo or video, for screen readers
 *   credit: { text: 'Photo: Name / Source (licence)', url: 'https://...' }
 *           only needed for photos that are not your own; listed on credits.html
 * Leave photo and video as '' and the card simply shows no picture.
 */
window.KITCHEN = {
  name: "Jameel's Kitchen",
  tagline: 'Home Kitchen · Mumbra',
  currency: '₹',

  /* Contact details: shown in the header. Empty fields are simply not shown.
     whatsapp: digits only with country code, e.g. '919800000000'.
     orderButton: true turns on ordering (needs whatsapp): customers add dishes to
     a cart and send the order as a ready-written WhatsApp message. */
  contact: {
    owner: '',
    whatsapp: '919619446733',
    orderButton: true
  },

  categories: [
    {
      id: 'parathas', title: 'Parathas', colour: '#d9541e',
      photo: 'media/parathas.jpg', video: '', alt: 'Aloo paratha served with dal, curd and pickle',
      credit: { text: 'AjayDas, CC BY-SA 4.0, via Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Aloo_paratha_served_with_daal%2C_curd_and_achar.jpg' },
      items: [
        { name: 'Aloo Paratha with Chutney', veg: true, price: 30 },
        { name: 'Palak Paratha', veg: true, price: 25 },
        { name: 'Masala Paratha', veg: true, price: 20 },
        { name: 'Vegetable Roti', veg: true, price: 15 },
        { name: 'Methi Paratha', veg: true, price: 20 }
      ]
    },
    {
      id: 'sandwiches', title: 'Sandwiches', colour: '#2e7d4f',
      photo: 'media/sandwiches.jpg', video: '', alt: 'Grilled chicken sandwich with cucumber and tomato slices',
      credit: { text: 'Milanography, CC BY-SA 4.0, via Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Chicken_sandwich_in_India.jpg' },
      items: [
        { name: 'Chicken Mayonnaise Sandwich', veg: false, price: 40 },
        { name: 'Chutney Cheese Sandwich', veg: true, price: 30 },
        { name: 'Mayo Corn Sandwich', veg: true, price: 35 },
        { name: 'Vegetable Sandwich', veg: true, price: 35 }
      ]
    },
    {
      id: 'pav-burgers', title: 'Pav & Burgers', colour: '#c0392b',
      photo: 'media/pav-burgers.jpg', video: '', alt: 'Vada pav served in paper wraps',
      credit: { text: 'Ravi Talwar, CC BY-SA 4.0, via Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Indian_(Mumbai)_Vada_Pav.jpg' },
      items: [
        { name: 'Chicken Cheese Burger', veg: false, price: 70 },
        { name: 'Veg Cheese Burger', veg: true, price: 60 },
        { name: 'Vada Pav', veg: true, price: 20 },
        { name: 'Pav Bhaji', veg: true, note: '2 Pav', price: 40 }
      ]
    },
    {
      id: 'samosa', title: 'Samosa', colour: '#b7791f',
      photo: 'media/samosa.jpg', video: '', alt: 'Samosa on a plate with chutneys',
      credit: { text: 'Oo91, CC BY-SA 4.0, via Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Samosa_from_indian_resto_warsaw_poland_IMG_20191001_171954_-_copy.jpg' },
      items: [
        { name: 'Chicken Samosa', veg: false, price: 40, priceNote: '2 pcs' },
        { name: 'Dal Samosa', veg: true, price: 40, priceNote: '3 pcs' }
      ]
    },
    {
      id: 'chana-rice', title: 'Chana & Rice', colour: '#00796b',
      photo: 'media/chana-rice.jpg', video: '', alt: 'Plate of kanda poha with a slice of lemon',
      credit: { text: 'Pranit pawar, CC BY-SA 4.0, via Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Maharastrian_Kanda_Poha.jpg' },
      items: [
        { name: 'Chana Bateta', veg: true, price: 35 },
        { name: 'Sabudana Khichdi', veg: true, price: 40 },
        { name: 'Poha', veg: true, price: 30 },
        { name: 'Upma', veg: true, price: 30 }
      ]
    },
    {
      id: 'pattice', title: 'Pattice', colour: '#8e44ad',
      photo: 'media/pattice.jpg', video: '', alt: 'Fried cutlets on a plate with sauce',
      credit: { text: 'BKhushboo, CC BY-SA 4.0, via Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Cutlet.jpg' },
      items: [
        { name: 'Chicken Pattice Pav', veg: false, price: 25 },
        { name: 'Chicken Kheema Pattice with 1 Roti', veg: false, price: 30 }
      ]
    },
    {
      id: 'specials', title: 'Specials', colour: '#a61e4d',
      photo: 'media/specials.jpg', video: '', alt: 'Seekh kababs with roti, chutney and salad',
      credit: { text: 'Miansari66, CC0, via Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Seekh_Kabab_2.JPG' },
      items: [
        { name: 'Chicken Seekh Roti', veg: false, price: 40 },
        { name: 'Chicken Malai Seekh Roti', veg: false, price: 40 }
      ]
    },
    {
      id: 'snacks-meals', title: 'Other Snacks & Meals', colour: '#1f5f8b',
      photo: 'media/snacks-meals.jpg', video: '', alt: 'Puri with aloo bhaji and chutney',
      credit: { text: 'Ask27, CC BY-SA 4.0, via Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Puri_Bhajji_in_Mumbai_Restaurant.JPG' },
      items: [
        { name: 'Shami Kabab Pav', veg: false, price: 30 },
        { name: 'Puri Aloo Bhaji', veg: true, price: 60 },
        { name: 'Roti', veg: true, note: 'Morning Delivery Only', price: 7 },
        { name: 'Veg Hakka Noodles', veg: true, price: 30 }
      ]
    },
    {
      id: 'healthy-bites', title: 'Healthy Bites', colour: '#5b8c1a',
      photo: 'media/healthy-bites.jpg', video: '', alt: 'Hara bhara kababs with dips',
      credit: { text: 'Kanikatwl, CC BY-SA 4.0, via Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Hara_bhara_kabab-.JPG' },
      items: [
        { name: 'Spinach Pattices Hara Bhara', veg: true, note: 'with 1 Roti', price: 30 },
        { name: 'Chicken Kheema Cutlet Pav', veg: false, price: 30 }
      ]
    }
  ]
};
