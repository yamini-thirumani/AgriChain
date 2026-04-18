const dotenv = require("dotenv");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("./models/User");
const Crop = require("./models/Crop");
const Order = require("./models/Order");
const Shipment = require("./models/Shipment");
const TraceLog = require("./models/TraceLog");
const freshnessScore = require("./utils/freshnessScore");

dotenv.config({ override: true });

const daysAgo = (days) => {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
};

const daysAgoPlusHours = (days, hours) => {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000 + hours * 60 * 60 * 1000);
};

const daysFromNow = (days) => {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
};

const runSeed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const collections = ["tracelogs", "shipments", "orders", "crops", "users"];
    for (const name of collections) {
      try {
        await mongoose.connection.collection(name).deleteMany({});
      } catch (error) {
        if (!String(error.message).toLowerCase().includes("ns not found")) {
          throw error;
        }
      }
    }

    const hashedPassword = await bcrypt.hash("Test@1234", 10);

    const users = await User.create([
      {
        name: "Ravi Kumar",
        email: "farmer@agrichain.com",
        password: hashedPassword,
        role: "farmer",
        location: { district: "Kurnool", state: "Andhra Pradesh" },
        ratingScore: 4.5,
        ratingCount: 12,
      },
      {
        name: "Priya Stores",
        email: "retailer@agrichain.com",
        password: hashedPassword,
        role: "retailer",
        location: { district: "Hyderabad", state: "Telangana" },
      },
      {
        name: "Abdul Transport",
        email: "transporter@agrichain.com",
        password: hashedPassword,
        role: "transporter",
        location: { district: "Kurnool", state: "Andhra Pradesh" },
        vehicleDetails: "Tata Ace - TS 09 AB 1234",
        serviceRegion: "Kurnool to Hyderabad",
      },
      {
        name: "Demo Consumer",
        email: "consumer@agrichain.com",
        password: hashedPassword,
        role: "consumer",
        location: { district: "Hyderabad", state: "Telangana" },
      },
    ]);

    const farmer = users.find((user) => user.email === "farmer@agrichain.com");
    const retailer = users.find((user) => user.email === "retailer@agrichain.com");
    const transporter = users.find((user) => user.email === "transporter@agrichain.com");

    const cropPayloads = [
      {
        name: "Fresh Tomatoes",
        type: "vegetable",
        quantity: 500,
        unit: "kg",
        pricePerUnit: 18,
        harvestDate: daysAgo(2),
        status: "available",
        description: "Premium quality tomatoes from Kurnool. No pesticides used.",
      },
      {
        name: "Alphonso Mangoes",
        type: "fruit",
        quantity: 200,
        unit: "kg",
        pricePerUnit: 85,
        harvestDate: daysAgo(1),
        status: "available",
        description: "Naturally ripened Alphonso mangoes. Direct from orchard.",
      },
      {
        name: "Red Onions",
        type: "vegetable",
        quantity: 1000,
        unit: "kg",
        pricePerUnit: 22,
        harvestDate: daysAgo(5),
        status: "available",
        description: "Fresh red onions, well sorted and cleaned.",
      },
      {
        name: "Basmati Rice",
        type: "grain",
        quantity: 50,
        unit: "quintal",
        pricePerUnit: 42,
        harvestDate: daysAgo(3),
        status: "delivered",
        description: "Long grain basmati rice, naturally dried.",
      },
      {
        name: "Green Chillies",
        type: "vegetable",
        quantity: 150,
        unit: "kg",
        pricePerUnit: 35,
        harvestDate: new Date(),
        status: "available",
        description: "Fresh spicy green chillies harvested this morning.",
      },
      {
        name: "Turmeric",
        type: "spice",
        quantity: 80,
        unit: "kg",
        pricePerUnit: 110,
        harvestDate: daysAgo(4),
        status: "available",
        description: "Pure organic turmeric. High curcumin content.",
      },
      {
        name: "Fresh Spinach",
        type: "vegetable",
        quantity: 300,
        unit: "kg",
        pricePerUnit: 12,
        harvestDate: daysAgo(1),
        status: "available",
        description: "Leafy spinach, washed and bundle-packed.",
      },
      {
        name: "Watermelon",
        type: "fruit",
        quantity: 400,
        unit: "kg",
        pricePerUnit: 25,
        harvestDate: daysAgo(2),
        status: "available",
        description: "Sweet seasonal watermelons from Kurnool farms.",
      },
      {
        name: "Groundnuts",
        type: "grain",
        quantity: 100,
        unit: "quintal",
        pricePerUnit: 55,
        harvestDate: daysAgo(6),
        status: "available",
        description: "Dry groundnuts, sorted for oil and snack grade.",
      },
      {
        name: "Fresh Tomatoes",
        type: "vegetable",
        quantity: 100,
        unit: "kg",
        pricePerUnit: 18,
        harvestDate: daysAgo(4),
        status: "delivered",
        description: "Premium quality tomatoes from Kurnool. No pesticides used.",
      },
    ];

    const crops = await Crop.create(
      cropPayloads.map((crop) => ({
        ...crop,
        farmerId: farmer._id,
        freshnessScore: freshnessScore(crop.harvestDate),
      }))
    );

    const basmatiCrop = crops.find((crop) => crop.name === "Basmati Rice");
    const tomatoDeliveredCrop = crops
      .filter((crop) => crop.name === "Fresh Tomatoes" && crop.status === "delivered")
      .at(0);
    const tomatoAvailableCrop = crops.find((crop) => crop.name === "Fresh Tomatoes" && crop.status === "available");

    const order1 = await Order.create({
      cropId: basmatiCrop._id,
      retailerId: retailer._id,
      farmerId: farmer._id,
      quantity: 30,
      totalPrice: 1260,
      status: "delivered",
    });

    const shipment1 = await Shipment.create({
      orderId: order1._id,
      transporterId: transporter._id,
      pickupAddress: "Kurnool, Andhra Pradesh",
      deliveryAddress: "Hyderabad, Telangana",
      currentStatus: "delivered",
      qrId: "demo-qr-rice-001",
      qrCodeUrl: "/uploads/qr-demo-rice-001.png",
      estimatedDelivery: daysAgo(1),
      checkpoints: [
        {
          status: "picked_up",
          note: "30 quintals loaded. All bags intact.",
          timestamp: daysAgo(3),
        },
        {
          status: "in_transit",
          note: "Departing Kurnool. Road conditions good.",
          timestamp: daysAgoPlusHours(2, 6),
        },
        {
          status: "delivered",
          note: "Delivered to Priya Stores. All bags received in good condition.",
          timestamp: daysAgo(1),
        },
      ],
    });

    await TraceLog.create({
      shipmentId: shipment1._id,
      events: [
        {
          actor: "Ravi Kumar",
          role: "farmer",
          action: "Order accepted by farmer. Shipment created.",
          timestamp: daysAgo(4),
        },
        {
          actor: "Abdul Transport",
          role: "transporter",
          action: "Delivery accepted by transporter.",
          timestamp: daysAgoPlusHours(3, 2),
        },
        {
          actor: "Abdul Transport",
          role: "transporter",
          action: "Checkpoint: picked_up",
          note: "30 quintals loaded. All bags intact.",
          timestamp: daysAgoPlusHours(3, 4),
        },
        {
          actor: "Abdul Transport",
          role: "transporter",
          action: "Checkpoint: in_transit",
          note: "Departing Kurnool. Road conditions good.",
          timestamp: daysAgoPlusHours(2, 6),
        },
        {
          actor: "Abdul Transport",
          role: "transporter",
          action: "Checkpoint: delivered",
          note: "Delivered to Priya Stores. All bags received in good condition.",
          timestamp: daysAgo(1),
        },
        {
          actor: "Priya Stores",
          role: "retailer",
          action: "Delivery confirmed by retailer.",
          timestamp: daysAgoPlusHours(1, 2),
        },
      ],
    });

    const order2 = await Order.create({
      cropId: tomatoDeliveredCrop._id,
      retailerId: retailer._id,
      farmerId: farmer._id,
      quantity: 100,
      totalPrice: 1800,
      status: "delivered",
    });

    const shipment2 = await Shipment.create({
      orderId: order2._id,
      transporterId: transporter._id,
      pickupAddress: "Kurnool, Andhra Pradesh",
      deliveryAddress: "Hyderabad, Telangana",
      currentStatus: "delivered",
      qrId: "demo-qr-tomato-002",
      qrCodeUrl: "/uploads/qr-demo-tomato-002.png",
      estimatedDelivery: daysAgo(2),
      checkpoints: [
        {
          status: "picked_up",
          note: "100kg loaded in temperature-controlled section.",
          timestamp: daysAgo(4),
        },
        {
          status: "delivered",
          note: "Tomatoes delivered fresh. No damage.",
          timestamp: daysAgo(3),
        },
      ],
    });

    const order3 = await Order.create({
      cropId: tomatoAvailableCrop._id,
      retailerId: retailer._id,
      farmerId: farmer._id,
      quantity: 50,
      totalPrice: 900,
      status: "accepted",
    });

    await Crop.findByIdAndUpdate(tomatoAvailableCrop._id, { status: "ordered" });

    const shipment3 = await Shipment.create({
      orderId: order3._id,
      transporterId: transporter._id,
      pickupAddress: "Kurnool, Andhra Pradesh",
      deliveryAddress: "Hyderabad, Telangana",
      currentStatus: "assigned",
      qrId: "demo-qr-intransit-003",
      qrCodeUrl: "/uploads/qr-demo-intransit-003.png",
      estimatedDelivery: daysFromNow(1),
      checkpoints: [],
    });

    await TraceLog.create({
      shipmentId: shipment3._id,
      events: [
        {
          actor: "Ravi Kumar",
          role: "farmer",
          action: "Order accepted by farmer. Shipment created.",
          timestamp: daysAgoPlusHours(0, -5),
        },
        {
          actor: "Abdul Transport",
          role: "transporter",
          action: "Delivery accepted by transporter.",
          timestamp: daysAgoPlusHours(0, -3),
        },
      ],
    });

    await TraceLog.create({
      shipmentId: shipment2._id,
      events: [
        {
          actor: "Ravi Kumar",
          role: "farmer",
          action: "Order accepted by farmer. Shipment created.",
          timestamp: daysAgo(5),
        },
        {
          actor: "Abdul Transport",
          role: "transporter",
          action: "Delivery accepted by transporter.",
          timestamp: daysAgoPlusHours(4, 1),
        },
        {
          actor: "Abdul Transport",
          role: "transporter",
          action: "Checkpoint: picked_up",
          note: "100kg loaded in temperature-controlled section.",
          timestamp: daysAgoPlusHours(4, 3),
        },
        {
          actor: "Abdul Transport",
          role: "transporter",
          action: "Checkpoint: delivered",
          note: "Tomatoes delivered fresh. No damage.",
          timestamp: daysAgo(3),
        },
        {
          actor: "Priya Stores",
          role: "retailer",
          action: "Delivery confirmed by retailer.",
          timestamp: daysAgoPlusHours(3, 1),
        },
      ],
    });

    console.log("===========================================");
    console.log("AgriChain Seed Complete");
    console.log("===========================================");
    console.log("Users created    : 4");
    console.log("Crops created    : 10");
    console.log("Orders created   : 3");
    console.log("Shipments created: 3");
    console.log("TraceLogs created: 3");
    console.log("");
    console.log("Demo QR URLs (for consumer trace demo):");
    console.log("  Rice  : http://localhost:5000/api/trace/demo-qr-rice-001");
    console.log("  Tomato: http://localhost:5000/api/trace/demo-qr-tomato-002");
    console.log("  In-transit demo: http://localhost:5000/api/trace/demo-qr-intransit-003");
    console.log("");
    console.log("Login credentials (all passwords: Test@1234):");
    console.log("  Farmer     : farmer@agrichain.com");
    console.log("  Retailer   : retailer@agrichain.com");
    console.log("  Transporter: transporter@agrichain.com");
    console.log("===========================================");

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error.message);
    await mongoose.connection.close();
    process.exit(1);
  }
};

runSeed();
