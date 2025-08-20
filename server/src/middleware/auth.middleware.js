export const protectRoute = async (req, res, next) => {
  if (!req.auth().isAuthenticated) {
    res.status(401).json({ message: "User is not authenticated" });
  }
  next();
};
