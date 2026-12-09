const Crash = () => {
  throw new Error("Simulated crash triggered on /crash to verify ErrorBoundary.");
};

export default Crash;
