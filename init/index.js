require("dotenv").config();
const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const mbxGeocoding = require("@mapbox/mapbox-sdk/services/geocoding");

const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";
const geocodingClient = mbxGeocoding({ accessToken: process.env.MAP_TOKEN });

main()
  .then(() => {
    console.log("connected to db");
  })
  .catch((err) => {
    console.log(err);
  });

async function main() {
  await mongoose.connect(MONGO_URL);
}

const initdb = async () => {
  const updatedData = [];
  for (let obj of initData.data) {
    let geometry = { type: "Point", coordinates: [77.209, 28.6139] };
    try {
      let response = await geocodingClient
        .forwardGeocode({
          query: `${obj.location}, ${obj.country}`,
          limit: 1,
        })
        .send();

      if (response.body.features && response.body.features.length > 0) {
        geometry = response.body.features[0].geometry;
      }
    } catch (err) {
      console.log(`Geocoding failed for ${obj.location}, using fallback.`);
    }

    updatedData.push({
      ...obj,
      owner: "6b2f993e6f0e6b7e6d7930ae",
      geometry,
      category: detectCategory(obj),
    });
  }

  await Listing.deleteMany({});
  await Listing.insertMany(updatedData);
  console.log("data was initialized! Count:", updatedData.length);
  mongoose.connection.close();
};

function detectCategory(obj) {
  const text = `${obj.title} ${obj.description} ${obj.location}`.toLowerCase();

  if (text.includes("mountain") || text.includes("alps") || text.includes("aspen") || text.includes("banff") || text.includes("cabin") || text.includes("ski")) {
    return "mountains";
  }
  if (text.includes("castle") || text.includes("palace") || text.includes("villa") || text.includes("chateau") || text.includes("historic")) {
    return "castles";
  }
  if (text.includes("pool") || text.includes("beach") || text.includes("ocean") || text.includes("island") || text.includes("tropical") || text.includes("overwater")) {
    return "amazing pools";
  }
  if (text.includes("camp") || text.includes("treehouse") || text.includes("safari") || text.includes("tent") || text.includes("forest") || text.includes("lodge")) {
    return "camping";
  }
  if (text.includes("farm") || text.includes("cottage") || text.includes("countryside") || text.includes("ranch") || text.includes("cotswolds")) {
    return "farms";
  }
  if (text.includes("snow") || text.includes("arctic") || text.includes("ice") || text.includes("glacier") || text.includes("winter")) {
    return "arctic";
  }
  if (text.includes("loft") || text.includes("apartment") || text.includes("penthouse") || text.includes("city") || text.includes("downtown") || text.includes("tokyo") || text.includes("new york") || text.includes("florence")) {
    return "iconic cities";
  }
  if (text.includes("room") || text.includes("suite") || text.includes("brownstone") || text.includes("canal house")) {
    return "rooms";
  }
  return "trending"; // default fallback
}

initdb();