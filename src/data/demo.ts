export type Product = { id: number; name: string; category: string; price: number; stock: number; unit: string; image: string; expiry: string; supplier: string };
export const photos = {
 market: 'https://images.unsplash.com/photo-1607349913338-fca6f7fc42d0?auto=format&fit=crop&w=1400&q=85', tomatoes: 'https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=700&q=85', milk: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=700&q=85', bread: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=85', bananas: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=700&q=85', rice: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=700&q=85', eggs: 'https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=700&q=85', oranges: 'https://images.unsplash.com/photo-1547514701-42782101795e?auto=format&fit=crop&w=700&q=85', greens: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=700&q=85'
};
export const initialProducts: Product[] = [
 {id:1,name:'Fresh tomatoes',category:'Vegetables',price:80,stock:42,unit:'kg',image:photos.tomatoes,expiry:'3 days',supplier:'Greenfield Produce'},
 {id:2,name:'Farm fresh milk',category:'Dairy & eggs',price:95,stock:8,unit:'litre',image:photos.milk,expiry:'2 days',supplier:'Meadow Dairy'},
 {id:3,name:'Whole wheat bread',category:'Bakery',price:65,stock:16,unit:'loaf',image:photos.bread,expiry:'2 days',supplier:'Morning Bake'},
 {id:4,name:'Sweet bananas',category:'Fruits',price:120,stock:35,unit:'dozen',image:photos.bananas,expiry:'4 days',supplier:'Greenfield Produce'},
 {id:5,name:'Premium miniket rice',category:'Pantry',price:72,stock:120,unit:'kg',image:photos.rice,expiry:'180 days',supplier:'Harvest Supply'},
 {id:6,name:'Free-range eggs',category:'Dairy & eggs',price:145,stock:12,unit:'dozen',image:photos.eggs,expiry:'12 days',supplier:'Meadow Dairy'},
 {id:7,name:'Juicy oranges',category:'Fruits',price:220,stock:28,unit:'kg',image:photos.oranges,expiry:'7 days',supplier:'Greenfield Produce'},
 {id:8,name:'Fresh leafy greens',category:'Vegetables',price:40,stock:24,unit:'bunch',image:photos.greens,expiry:'2 days',supplier:'Greenfield Produce'},
];
export const initialLedger = [ {name:'Rahim Ahmed',initials:'RA',balance:2450,due:'Dec 05',risk:'Regular',color:'sage'}, {name:'Nusrat Jahan',initials:'NJ',balance:1280,due:'Dec 06',risk:'Regular',color:'peach'}, {name:'Kamal Uddin',initials:'KU',balance:3800,due:'Nov 28',risk:'Overdue',color:'lavender'}, {name:'Farhana Islam',initials:'FI',balance:950,due:'Dec 08',risk:'Regular',color:'sage'} ];
export const money = (n:number) => '৳' + n.toLocaleString('en-IN');
