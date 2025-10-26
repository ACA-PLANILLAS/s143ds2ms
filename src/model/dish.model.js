const pool = require("../connection/database");

module.exports = {
  createDishModel: (setData) => {
    return new Promise((resolve, reject) => {
      pool.query("INSERT INTO dish SET ?", setData, (err, result) => {
        if (err) return reject(err);
        return resolve(setData);
      });
    });
  },

  getAllDishesModel: () => {
    return new Promise((resolve, reject) => {
      pool.query(
        "SELECT * FROM dish WHERE is_active = 1 ORDER BY created_at DESC",
        (err, result) => {
          if (err) return reject(err);
          return resolve(result);
        }
      );
    });
  },

  getDishByIdModel: (id) => {
    return new Promise((resolve, reject) => {
      pool.query("SELECT * FROM dish WHERE id = ?", [id], (err, result) => {
        if (err) return reject(err);
        return resolve(result);
      });
    });
  },

  updateDishModel: (setData, id) => {
    return new Promise((resolve, reject) => {
      pool.query(
        "UPDATE dish SET ? WHERE id = ?",
        [setData, id],
        (err, result) => {
          if (err) return reject(err);
          return resolve({ id, ...setData });
        }
      );
    });
  },

  deleteDishModel: (id) => {
    return new Promise((resolve, reject) => {
      pool.query("DELETE FROM dish WHERE id = ?", [id], (err, result) => {
        if (err) return reject(err);
        return resolve({ id });
      });
    });
  },

  adjustStockModel: (dishId, delta) => {
    return new Promise((resolve, reject) => {
      pool.query(
        "UPDATE dish SET available_stock = available_stock + ? WHERE id = ? AND (available_stock + ?) >= 0",
        [delta, dishId, delta],
        (err, result) => {
          if (err) return reject(err);
          // result.affectedRows === 1 => actualización exitosa
          return resolve(result);
        }
      );
    });
  },

  getDishByNameModel: (name) => {
    return new Promise((resolve, reject) => {
      pool.query(
        "SELECT * FROM dish WHERE name = ? LIMIT 1",
        [name],
        (err, result) => {
          if (err) return reject(err);
          return resolve(result);
        }
      );
    });
  },
};
