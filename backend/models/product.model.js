import mongoose from 'mongoose';
// import {Double} from "mongodb";

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  image: {
    type: [String],
    required: true
  },
  description: {
    type: String,
    default: ""
  },
  id: {
    type: String,
    default: ""
  },
  isNew: {
    type: Boolean,
    required: false,
    default: false
  },
  categoryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
    required: true
  },
  categories: {
    type: [mongoose.Schema.Types.ObjectId],
    ref: "Category",
    default: [],
  },
  brandId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Brand",
    required: false,
    default: null  // Allow null values for optional fields
  },
  stockNumber: {
    type: Number,
    required: true
  },
  sortOrder: {
    type: Number,
    default: 0,
  },
  gender: {
    type: String,
    required: false,
    enum: ['نسائي','رجالي','أطفال']
  },
  color: {
    type: String,
    required: false,
  },
  variants: [
    {
      color: String,
      stockNumber: Number,
      image: String,
    },
  ],
  isMultiColor: {
    type: Boolean,
    default: false
  },
  size: {
    type: String,
    required: false,
    enum: [null, '', 'صغير', 'وسط', 'كبير'],
    default: null,
  },
  customerPrice: {
    type: Number,
    required: true,
  },
  wholesalerPrice: {
    type: Number,
    required: true,
  },
  featured: {
    type: Boolean,
    default: false,
  },
  salePrice: {
    type: Number,
    required: false,
  },
  isSoldOut: {
    type: Boolean,
    required: false,
    default: false
  },
  isOnSale: {
    type: Boolean,
    required: false,
    default: false
  },
  isSoon: {
    type: Boolean,
    required: false,
    default: false
  },
  numOfClicks: {
    type: Number,
    default: 0
  },
},{timestamps: true})

const Product = mongoose.model("Product", productSchema);

export default Product;