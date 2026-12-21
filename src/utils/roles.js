// Etiquetas de los dos tipos de cuenta. En la base de datos única:
//   customer -> clientes de la tienda (colección "contactos" con clave)
//   admin    -> personal del panel (colección "usuarios"); su rol concreto
//               ("Administrador", "Atención al cliente"...) llega en user.rol
export const ROLE_LABELS = { customer: "Lector", admin: "Administrador" };

export const roleLabelOf = (user) => user?.rol || ROLE_LABELS[user?.role] || "";
