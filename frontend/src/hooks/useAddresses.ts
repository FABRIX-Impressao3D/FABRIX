import { useCallback } from "react";
import { listAddresses } from "../services/addressService";
import useResource from "./useResource";

const LOAD_ERROR = "Não foi possível carregar seus endereços.";

const useAddresses = () => {
  const loader = useCallback(
    (_arg: null, signal: AbortSignal) => listAddresses(signal),
    [],
  );
  const { data, loading, error, refresh } = useResource(loader, null, LOAD_ERROR);

  return { addresses: data, loading, error, refresh };
};

export default useAddresses;
