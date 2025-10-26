const userRoutes = require("./user.routes");
const userOwnRoutes = require("./user_own.routes");
const dishRoutes = require("./dish.routes");
const orderRoutes = require("./order.routes");

const allRoutes = [
  // ...commentRoutes,
  // ...commentOwnRoutes,
  ...userRoutes,
  ...userOwnRoutes,
  ...dishRoutes,
  ...orderRoutes,
];

module.exports = allRoutes;
