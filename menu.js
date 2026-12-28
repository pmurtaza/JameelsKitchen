/*
 * Jameel's Kitchen: all the content of the site lives in this one file.
 *
 * To change a price: edit the `price` number of the item (prices are in rupees).
 * To add a dish:     add a line { name: '...', price: 00 } to the right category.
 * `note` is optional small text shown beside the dish or price, e.g. '2 pcs'.
 *
 * Each category has one media slot at the top of its card:
 *   photo:  path to an image, e.g. 'media/parathas.jpg'
 *   video:  path to a video,  e.g. 'media/parathas.mp4'  (shown instead of the photo;
 *           the photo then becomes the still shown before the video plays)
 *   alt:    one line describing the photo or video, for screen readers
 *   credit: { text: 'Photo: Name / Source (licence)', url: 'https://...' }
 *           only needed for photos that are not your own
 * Leave photo and video as '' and the card simply shows no picture.
 */
window.KITCHEN = {
  name: "Jameel's Kitchen",
  tagline: 'Home Kitchen · Mumbra',
  currency: '₹',

  /* Contact details: left empty until the owner confirms they may be published.
     whatsapp: digits only with country code, e.g. '919800000000'.
     orderButton: true shows an "Order on WhatsApp" button (needs whatsapp). */
  contact: {
    owner: '',
    whatsapp: '',
    orderButton: false
  },

  categories: [
    {
      id: 'parathas', title: 'Parathas', colour: '#d9541e',
      photo: '', video: '', alt: '', credit: null,
      items: [
        { name: 'Aloo Paratha with Chutney', price: 30 },
        { name: 'Palak Paratha', price: 25 },
        { name: 'Masala Paratha', price: 20 },
        { name: 'Vegetable Roti', price: 15 },
        { name: 'Methi Paratha', price: 20 }
      ]
    },
    {
      id: 'sandwiches', title: 'Sandwiches', colour: '#2e7d4f',
      photo: '', video: '', alt: '', credit: null,
      items: [
        { name: 'Chicken Mayonnaise Sandwich', price: 40 },
        { name: 'Chutney Cheese Sandwich', price: 30 },
        { name: 'Mayo Corn Sandwich', price: 35 },
        { name: 'Vegetable Sandwich', price: 35 }
      ]
    },
    {
      id: 'pav-burgers', title: 'Pav & Burgers', colour: '#c0392b',
      photo: '', video: '', alt: '', credit: null,
      items: [
        { name: 'Chicken Cheese Burger', price: 70 },
        { name: 'Veg Chicken Cheese Burger', price: 60 },
        { name: 'Vada Pav', price: 20 },
        { name: 'Pav Bhaji', note: '2 Pav', price: 40 }
      ]
    },
    {
      id: 'samosa', title: 'Samosa', colour: '#b7791f',
      photo: '', video: '', alt: '', credit: null,
      items: [
        { name: 'Chicken Samosa', price: 40, priceNote: '2 pcs' },
        { name: 'Dal Samosa', price: 40, priceNote: '3 pcs' }
      ]
    },
    {
      id: 'chana-rice', title: 'Chana & Rice', colour: '#00796b',
      photo: '', video: '', alt: '', credit: null,
      items: [
        { name: 'Chana Bateta', price: 35 },
        { name: 'Sabudana Khichdi', price: 40 },
        { name: 'Poha', price: 30 },
        { name: 'Upma', price: 30 }
      ]
    },
    {
      id: 'pattice', title: 'Pattice', colour: '#8e44ad',
      photo: '', video: '', alt: '', credit: null,
      items: [
        { name: 'Chicken Pattice Pav', price: 25 },
        { name: 'Chicken Kheema Pattice with 1 Roti', price: 30 }
      ]
    },
    {
      id: 'specials', title: 'Specials', colour: '#a61e4d',
      photo: '', video: '', alt: '', credit: null,
      items: [
        { name: 'Chicken Seekh Roti', price: 40 },
        { name: 'Chicken Malai Seekh Roti', price: 40 }
      ]
    },
    {
      id: 'snacks-meals', title: 'Other Snacks & Meals', colour: '#1f5f8b',
      photo: '', video: '', alt: '', credit: null,
      items: [
        { name: 'Shami Kabab Pav', price: 30 },
        { name: 'Puri Aloo Bhaji', price: 60 },
        { name: 'Roti', note: 'Morning Delivery Only', price: 7 },
        { name: 'Veg Hakka Noodles', price: 30 }
      ]
    },
    {
      id: 'healthy-bites', title: 'Healthy Bites', colour: '#5b8c1a',
      photo: '', video: '', alt: '', credit: null,
      items: [
        { name: 'Spinach Pattices Hara Bhara', note: 'with 1 Roti', price: 30 },
        { name: 'Chicken Kheema Cutlet Pav', price: 30 }
      ]
    }
  ]
};
