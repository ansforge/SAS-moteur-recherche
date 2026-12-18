export interface Queue<T> {
    /**
     * Push an element to the end of the queue
     */
    push(element: T): void;

    /**
     * Pop the first inserted element in the queue
     */
    pop(): T;

    get size(): number;
}