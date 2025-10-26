const pool = require("../connection/database");

module.exports = {
  createOrderModel: (setData) => {
    return new Promise((resolve, reject) => {
      pool.query("INSERT INTO `order` SET ?", setData, (err, result) => {
        if (err) return reject(err);
        return resolve(setData);
      });
    });
  },

  getOrderByIdModel: (id) => {
    return new Promise((resolve, reject) => {
      pool.query(
        "SELECT o.*, d.name as dishName, d.price as dishPrice, u.username FROM `order` o JOIN dish d ON o.dishId = d.id JOIN user u ON o.userId = u.id WHERE o.id = ?",
        [id],
        (err, result) => {
          if (err) return reject(err);
          return resolve(result);
        }
      );
    });
  },

  getAllOrdersModel: () => {
    return new Promise((resolve, reject) => {
      pool.query(
        "SELECT o.*, d.name AS dishName, u.username FROM `order` o JOIN dish d ON o.dishId = d.id JOIN user u ON o.userId = u.id ORDER BY o.order_date DESC",
        (err, result) => {
          if (err) return reject(err);
          return resolve(result);
        }
      );
    });
  },

  getUserOrdersModel: (userId) => {
    return new Promise((resolve, reject) => {
      pool.query(
        "SELECT o.*, d.name AS dishName, d.price as dishPrice, d.image_blob, d.image_mime FROM `order` o JOIN dish d ON o.dishId = d.id WHERE o.userId = ? ORDER BY o.order_date DESC",
        [userId],
        (err, result) => {
          if (err) return reject(err);
          return resolve(result);
        }
      );
    });
  },

  updateOrderModel: (id, setData) => {
    return new Promise((resolve, reject) => {
      pool.query(
        "UPDATE `order` SET ? WHERE id = ?",
        [setData, id],
        (err, result) => {
          if (err) return reject(err);
          return resolve({ id, ...setData });
        }
      );
    });
  },

  getActiveOrderByDishAndUserModel: (dishId, userId) => {
    return new Promise((resolve, reject) => {
      pool.query(
        "SELECT * FROM `order` WHERE dishId = ? AND userId = ? AND status = 'pending'",
        [dishId, userId],
        (err, result) => {
          if (err) return reject(err);
          return resolve(result);
        }
      );
    });
  },
};
