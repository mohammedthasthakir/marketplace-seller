import { useHistory } from "react-router";

const useHelper = () => {
  const history = useHistory();

  return {
    navigateTo: history.push,
    changeURLTo: (url) => {
      if (history.length) {
        history[0] = history[history.length - 1];
        history.length = 1;
      }
      return history.replace(url);
    }
  }
}
export default useHelper;
