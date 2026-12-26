const Booking = require("../models/booking.js");
const Listing = require("../models/listing.js");

module.exports.createBooking = async (req, res) => {
  const { id } = req.params;
  const { checkIn, checkOut, guests } = req.body.booking;

  // 👇 Paste it right here (before saving the booking):
  const conflict = await Booking.findOne({
    listing: id,
    status: "confirmed",
    checkIn: { $lt: new Date(checkOut) },
    checkOut: { $gt: new Date(checkIn) },
  });

  if (conflict) {
    req.flash("error", "Sorry, those dates are already booked!");
    return res.redirect(`/listings/${id}`);
  }

  // Only runs if there is NO conflict
  const listing = await Listing.findById(id);
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const nights = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  const totalPrice = Math.round(nights * listing.price * 1.18);

  const newBooking = new Booking({
    listing: id,
    guest: req.user._id,
    checkIn: start,
    checkOut: end,
    guests,
    totalPrice,
    status: "confirmed",
  });

  await newBooking.save();
  req.flash("success", "Booking confirmed!");
  res.redirect(`/listings/${id}`);
};