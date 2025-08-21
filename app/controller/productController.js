const fs = require("fs");
const path = require("path");
const Products = require("../model/productModel");
const { productValidation } = require("../helper/joiProduct");
const { search } = require("../router/AuthRouter");

class ProductController {
  async getProduct(req, res) {
    try {
      const products = await Products.find();
      res.render("product/index", {
        product:products,
        role: req.user?.role || null,
        messages: {
          error: req.flash("error"),
          success: req.flash("success")
        },
      search:"",
      });
    } catch (error) {
      console.error("Error fetching products:", error.message);
      req.flash("error", "Failed to fetch products");
      return res.redirect("/");
    }
  }
  async addProduct(req, res) {
    try {
      res.render("product/add", {
        role: req.user?.role || null,
        messages: {
          error: req.flash("error"),
          success: req.flash("success")
        }
      });
    } catch (error) {
      console.error("Error rendering add page:", error.message);
      req.flash("error", "Something went wrong");
      return res.redirect("/list");
    }
  }
  async createProduct(req, res) {
    try {
      const { error } = productValidation.validate(req.body);
      if (error) {
        req.flash("error", error.details[0].message);
        return res.redirect("/add");
      }

      const images = req.files ? req.files.map((file) => file.filename) : [];
      const { name, size, color, brand, price } = req.body;

      const newProduct = new Products({ name, size, color, brand, price, image: images });
      await newProduct.save();

      req.flash("success", "Product saved successfully");
      return res.redirect("/list");
    } catch (error) {
      console.error("Error creating product:", error.message);
      req.flash("error", "Failed to save product");
      return res.redirect("/add");
    }
  }
  async editProduct(req, res) {
    try {
      if (req.user.role === "employee") {
        req.flash("error", "Access Denied: Employees cannot edit products");
        return res.redirect("/list");
      }

      const product = await Products.findById(req.params.id);
      if (!product) {
        req.flash("error", "Product not found");
        return res.redirect("/list");
      }

      res.render("product/edit", {
        products: product,
        role: req.user?.role || null,
        messages: {
          error: req.flash("error"),
          success: req.flash("success")
        }
      });
    } catch (error) {
      console.error("Error rendering edit page:", error.message);
      req.flash("error", "Failed to load product");
      return res.redirect("/list");
    }
  }

  async updateProduct(req, res) {
    try {
      if (req.user.role === "employee") {
        req.flash("error", "Access Denied: Employees cannot update products");
        return res.redirect("/list");
      }

      const { error } = productValidation.validate(req.body);
      if (error) {
        req.flash("error", error.details[0].message);
        return res.redirect(`/edit/${req.params.id}`);
      }

      const product = await Products.findById(req.params.id);
      if (!product) {
        req.flash("error", "Product not found");
        return res.redirect("/list");
      }

      let images = product.image;
      if (req.files && req.files.length > 0) {
        // Delete old images
        product.image.forEach((img) => {
          const filePath = path.join(__dirname, "..", "upload", img);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        });
        images = req.files.map((file) => file.filename);
      }

      await Products.findByIdAndUpdate(req.params.id, {
        ...req.body,
        image: images
      });

      req.flash("success", "Product updated successfully");
      return res.redirect("/list");
    } catch (error) {
      console.error("Error updating product:", error.message);
      req.flash("error", "Failed to update product");
      return res.redirect("/list");
    }
  }
  async deleteProduct(req, res) {
    try {
      if (req.user.role === "employee" || req.user.role === "manager") {
        req.flash("error", "Access Denied: Only admins can delete products");
        return res.redirect("/list");
      }

      const product = await Products.findById(req.params.id);
      if (!product) {
        req.flash("error", "Product not found");
        return res.redirect("/list");
      }

      if (product.image.length > 0) {
        product.image.forEach((img) => {
          const filePath = path.join(__dirname, "..", "upload", img);
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        });
      }

      await Products.findByIdAndDelete(req.params.id);
      req.flash("success", "Product deleted successfully");
      return res.redirect("/list");
    } catch (error) {
      console.error("Error deleting product:", error.message);
      req.flash("error", "Failed to delete product");
      return res.redirect("/list");
    }
  }
async filterProduct(req, res) {
  try {
    let { size, brand, color, price, search } = req.body; // include search
    const filter = {};

    // Search by product name or description (case-insensitive)
    if (search && search.trim() !== "") {
      const searchRegex = new RegExp(search.trim(), "i");
      filter.$or = [
        { name: searchRegex },
        { description: searchRegex }
      ];
    }

    // Size
    if (size) {
      size = Array.isArray(size) ? size : [size];
      filter.size = { $in: size };
    }

    // Brand
    if (brand) {
      brand = Array.isArray(brand) ? brand : [brand];
      filter.brandname = { $in: brand }; // ensure it matches your DB field
    }

    // Color
    if (color) {
      color = Array.isArray(color) ? color : [color];
      filter.color = { $in: color };
    }

    // Price
    if (price) {
      price = Array.isArray(price) ? price : [price];

      const priceConditions = [];
      price.forEach((range) => {
        if (range.includes("-")) {
          const [min, max] = range.split("-").map(Number);
          priceConditions.push({ price: { $gte: min, $lte: max } });
        } else if (range.includes("+")) {
          const min = parseInt(range);
          priceConditions.push({ price: { $gte: min } });
        }
      });

      if (priceConditions.length > 0) {
        filter.$and = [...(filter.$and || []), { $or: priceConditions }];
      }
    }

    const products = await Products.find(filter);

    res.render("product/index", {
      product: products,
      role: req.user?.role || null,
      messages: {
        error: req.flash("error"),
        success: req.flash("success"),
      },
      search: search || "", // send back search term for input value
    });
  } catch (error) {
    console.error("Error filtering products:", error.message);
    req.flash("error", "Failed to filter products");
    return res.redirect("/filter");
  }
}



}

module.exports = new ProductController();
